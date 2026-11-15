<?php

namespace Tests\Feature;

use App\Models\{Brand, Category, DevicePassport, DeviceUnit, Listing, PassportVersion, ProductModel};
use Database\Seeders\InitMasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class CustomerCatalogScopeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitMasterDataSeeder::class);
        config(['assistant.provider' => 'openai', 'assistant.api_key' => null, 'assistant.fallback_provider' => null]);
    }

    private function cameraListing(): Listing
    {
        $category = Category::create(['name' => 'Máy ảnh']);
        $brand = Brand::firstOrCreate(['name' => 'Canon']);
        $model = ProductModel::create(['category_id' => $category->category_id, 'brand_id' => $brand->brand_id, 'model_name' => 'EOS M50']);
        $unit = DeviceUnit::create(['model_id' => $model->model_id, 'ownership_status' => 'COMPANY', 'physical_status' => 'AVAILABLE']);
        $passport = DevicePassport::create(['device_unit_id' => $unit->device_unit_id, 'current_version' => 1, 'status' => 'VERIFIED']);
        $version = PassportVersion::create(['passport_id' => $passport->passport_id, 'version_number' => 1, 'status' => 'ACTIVE', 'snapshot_data' => ['grade_code' => 'GRADE_A']]);

        return Listing::create([
            'device_unit_id' => $unit->device_unit_id,
            'passport_version_id' => $version->version_id,
            'title' => 'Canon EOS M50',
            'price' => 12900000,
            'status' => 'ACTIVE',
        ]);
    }

    public function test_camera_products_are_not_exposed_in_the_customer_catalog(): void
    {
        $camera = $this->cameraListing();

        $this->getJson('/api/catalog/listings')->assertOk()->assertJsonMissing(['listing_id' => $camera->listing_id]);
        $this->getJson('/api/catalog/listings/'.$camera->listing_id)->assertNotFound();
    }

    public function test_assistant_does_not_recommend_camera_products(): void
    {
        $camera = $this->cameraListing();
        $created = $this->postJson('/api/assistant/threads')->assertOk()->json('data');

        $response = $this->withHeader('X-Assistant-Token', $created['guest_token'])
            ->postJson('/api/assistant/threads/'.$created['thread']['id'].'/messages', [
                'body' => 'ReLoop có bán máy ảnh Canon không?',
                'client_key' => (string) Str::uuid(),
            ])->assertOk();

        $response->assertJsonPath('data.messages.1.payload.products', []);
        $this->assertStringContainsString('không kinh doanh máy ảnh', $response->json('data.messages.1.body'));
        $response->assertJsonMissing(['id' => $camera->listing_id]);
    }
}
