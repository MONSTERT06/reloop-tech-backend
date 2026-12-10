export const storeCategories = [
  {key:"phone",name:"Điện thoại",description:"iPhone, Samsung và điện thoại Android",image:"/images/journal/journal-phone.jpg"},
  {key:"laptop",name:"Laptop",description:"MacBook, laptop học tập và làm việc",image:"/images/editorial/laptop.jpg"},
  {key:"tablet",name:"Máy tính bảng",description:"iPad và máy tính bảng Android",image:"/images/editorial/tablet.jpg"},
  {key:"watch",name:"Đồng hồ",description:"Đồng hồ thông minh và thiết bị đeo",image:"/images/editorial/watch.jpg"},
];
export const shopUrl=(values:Record<string,string>)=>{const p=new URLSearchParams();Object.entries(values).forEach(([k,v])=>{if(v&&v!=="all")p.set(k,v);});return `/shop${p.size?`?${p}`:""}`;};
export const priceBands:Record<string,{name:string;min:number;max:number}>={all:{name:"Tất cả mức giá",min:0,max:Infinity},under5:{name:"Dưới 5 triệu",min:0,max:5000000},from5:{name:"Từ 5 đến dưới 10 triệu",min:5000000,max:10000000},from10:{name:"Từ 10 đến dưới 20 triệu",min:10000000,max:20000000},above20:{name:"Từ 20 triệu trở lên",min:20000000,max:Infinity}};
export const searchable=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase();

export interface MegaMenuModel{label:string;query:string}
interface SeriesRule{brand:string;label:string;query:string;pattern:RegExp}
interface ModelSource{title:string;device_unit?:{product_model?:{model_name?:string;brand?:{name?:string}}}}

const laptopSeriesRules:SeriesRule[]=[
  {brand:"Apple",label:"MacBook Air",query:"MacBook Air",pattern:/macbook\s*air/i},
  {brand:"Apple",label:"MacBook Pro",query:"MacBook Pro",pattern:/macbook\s*pro/i},
  {brand:"Apple",label:"MacBook",query:"MacBook",pattern:/macbook/i},
  {brand:"ASUS",label:"ASUS VivoBook",query:"ASUS VivoBook",pattern:/\bvivobook\b/i},
  {brand:"ASUS",label:"ASUS Zenbook",query:"ASUS Zenbook",pattern:/\bzenbook\b/i},
  {brand:"ASUS",label:"ASUS ROG Zephyrus",query:"ASUS ROG",pattern:/\brog\b/i},
  {brand:"ASUS",label:"ASUS TUF Gaming",query:"ASUS TUF",pattern:/\btuf\b/i},
  {brand:"ASUS",label:"ASUS ExpertBook",query:"ASUS ExpertBook",pattern:/\bexpertbook\b/i},
  {brand:"Acer",label:"Acer Nitro",query:"Acer Nitro",pattern:/\bnitro\b/i},
  {brand:"Acer",label:"Acer Aspire",query:"Acer Aspire",pattern:/\baspire\b/i},
  {brand:"Acer",label:"Acer Swift",query:"Acer Swift",pattern:/\bswift\b/i},
  {brand:"Dell",label:"Dell Inspiron",query:"Dell Inspiron",pattern:/\binspir?on\b/i},
  {brand:"Dell",label:"Dell Vostro",query:"Dell Vostro",pattern:/\bvostro\b/i},
  {brand:"Dell",label:"Dell Latitude",query:"Dell Latitude",pattern:/\blatitude\b/i},
  {brand:"Dell",label:"Dell XPS",query:"Dell XPS",pattern:/\bxps\b/i},
  {brand:"Dell",label:"Dell 15",query:"Dell 15 DC",pattern:/\b15\s+dc\d+/i},
  {brand:"HP",label:"HP Pavilion",query:"HP Pavilion",pattern:/\bpavilion\b/i},
  {brand:"HP",label:"HP Victus",query:"HP Victus",pattern:/\bvictus\b/i},
  {brand:"HP",label:"HP OmniBook",query:"HP OmniBook",pattern:/\bomnibook\b/i},
  {brand:"HP",label:"HP 14",query:"HP 14",pattern:/^.*\bhp\b.*\b14[-‑]/i},
  {brand:"HP",label:"HP 15",query:"HP 15",pattern:/^.*\bhp\b.*\b15[-‑]/i},
  {brand:"Lenovo",label:"Lenovo ThinkPad",query:"ThinkPad",pattern:/\bthinkpad\b/i},
  {brand:"Lenovo",label:"Lenovo IdeaPad",query:"Lenovo IdeaPad",pattern:/\bideapad\b/i},
  {brand:"Lenovo",label:"Lenovo Yoga",query:"Lenovo Yoga",pattern:/\byoga\b/i},
  {brand:"Lenovo",label:"Lenovo LOQ",query:"Lenovo LOQ",pattern:/\bloq\b/i},
  {brand:"LG",label:"LG Gram",query:"LG Gram",pattern:/\bgram\b/i},
  {brand:"MSI",label:"MSI Modern",query:"MSI Modern",pattern:/\bmodern\b/i},
  {brand:"MSI",label:"MSI Gaming",query:"MSI Gaming",pattern:/\bmsi\b.*\b(gaming|gf63|bravo|thin|katana)\b/i},
  {brand:"MSI",label:"MSI Katana",query:"MSI Katana",pattern:/\bkatana\b/i},
  {brand:"MSI",label:"MSI Prestige",query:"MSI Prestige",pattern:/\bprestige\b/i},
  {brand:"Microsoft",label:"Surface Pro",query:"Surface Pro",pattern:/\bsurface\s+pro\b/i},
  {brand:"Microsoft",label:"Surface Laptop",query:"Surface Laptop",pattern:/\bsurface\s+laptop\b/i},
  {brand:"Huawei",label:"Huawei MateBook",query:"MateBook",pattern:/\bmatebook\b/i},
];

const seriesRules:Record<string,SeriesRule[]>={
  laptop:laptopSeriesRules,
  phone:[
    {brand:"Apple",label:"iPhone 16",query:"iPhone 16",pattern:/\biphone\s*16\b/i},
    {brand:"Apple",label:"iPhone 15",query:"iPhone 15",pattern:/\biphone\s*15\b/i},
    {brand:"Apple",label:"iPhone 14",query:"iPhone 14",pattern:/\biphone\s*14\b/i},
    {brand:"Apple",label:"iPhone 13",query:"iPhone 13",pattern:/\biphone\s*13\b/i},
    {brand:"Apple",label:"iPhone 12",query:"iPhone 12",pattern:/\biphone\s*12\b/i},
    {brand:"Apple",label:"iPhone 11",query:"iPhone 11",pattern:/\biphone\s*11\b/i},
    {brand:"Samsung",label:"Samsung Galaxy S",query:"Samsung Galaxy S",pattern:/\bgalaxy\s*s\d+/i},
    {brand:"Samsung",label:"Samsung Galaxy Z",query:"Samsung Galaxy Z",pattern:/\bgalaxy\s*z\b/i},
    {brand:"Samsung",label:"Samsung Galaxy A",query:"Samsung Galaxy A",pattern:/\bgalaxy\s*a\d+/i},
    {brand:"OPPO",label:"OPPO Reno",query:"OPPO Reno",pattern:/\boppo\b.*\breno\b/i},
    {brand:"Xiaomi",label:"Xiaomi",query:"Xiaomi",pattern:/\bxiaomi\b/i},
    {brand:"OnePlus",label:"OnePlus",query:"OnePlus",pattern:/\boneplus\b/i},
    {brand:"ASUS",label:"ASUS ROG Phone",query:"ROG Phone",pattern:/\brog\s*phone\b/i},
    {brand:"Realme",label:"Realme",query:"Realme",pattern:/\brealme\b/i},
    {brand:"Nokia",label:"Nokia",query:"Nokia",pattern:/\bnokia\b/i},
  ],
};

function cleanModelLabel(brand:string,rawModel:string):string{
  const cleaned=rawModel
    .replace(/\s*\/.*$/,"")
    .replace(/\bchính\s*hãng\b/gi,"")
    .replace(/\b(?:N[HX]\.[A-Z0-9.]+|[A-Z0-9]{2,}[-]?[A-Z0-9]{4,})\s*(?:V\d+)?$/i,"")
    .replace(/\s+/g," ")
    .trim();
  const base=cleaned||rawModel.trim();
  if(!brand||base.toLowerCase().startsWith(brand.toLowerCase()))return base;
  return `${brand} ${base}`;
}

export function uniqueBrands(items:ModelSource[]):string[]{
  const byKey=new Map<string,string>();
  for(const item of items){
    const raw=(item.device_unit?.product_model?.brand?.name||"").trim();
    if(!raw)continue;
    const key=raw.toLowerCase();
    const prev=byKey.get(key);
    if(!prev||(/^[a-z]/.test(prev)&&!/^[a-z]/.test(raw))||(prev===prev.toUpperCase()&&raw!==raw.toUpperCase()&&!/^[a-z]/.test(raw))){
      byKey.set(key,raw);
    }
  }
  return [...byKey.values()].sort((a,b)=>a.localeCompare(b,"vi"));
}

export function megaMenuModels(category:string,items:ModelSource[],limit=7):MegaMenuModel[]{
  const rules=seriesRules[category];
  if(!rules){
    return [...new Set(items.map(p=>p.device_unit?.product_model?.model_name).filter((v):v is string=>!!v))]
      .sort()
      .slice(0,limit)
      .map(model=>({label:model,query:model}));
  }
  const buckets=new Map<string,{brand:string;label:string;query:string;count:number}>();
  for(const item of items){
    const brand=(item.device_unit?.product_model?.brand?.name||"").trim();
    const rawModel=(item.device_unit?.product_model?.model_name||"").trim();
    if(!rawModel&&!item.title)continue;
    const text=`${brand} ${rawModel} ${item.title}`;
    const matched=rules.find(r=>r.pattern.test(text));
    const key=matched?matched.label:cleanModelLabel(brand,rawModel||item.title);
    const query=matched?matched.query:key;
    const brandKey=(matched?.brand||brand||key).toLowerCase();
    const current=buckets.get(key);
    if(current)current.count+=1;
    else buckets.set(key,{brand:brandKey,label:key,query,count:1});
  }
  const sorted=[...buckets.values()].sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,"vi"));
  const picked:typeof sorted=[];
  const seenBrands=new Set<string>();
  for(const entry of sorted){
    if(picked.length>=limit)break;
    if(!seenBrands.has(entry.brand)){seenBrands.add(entry.brand);picked.push(entry);}
  }
  for(const entry of sorted){
    if(picked.length>=limit)break;
    if(!picked.includes(entry))picked.push(entry);
  }
  return picked.map(({label,query})=>({label,query}));
}
