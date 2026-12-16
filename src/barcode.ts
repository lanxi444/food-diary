import type {Dish} from './data'
const api='https://world.openfoodfacts.org/api/v2/product/'
const num=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)&&n>=0?n:0}
const r1=(v:number)=>Math.round(v*10)/10
export async function lookupBarcode(code:string):Promise<Dish>{
 const barcode=code.replace(/\D/g,'')
 if(barcode.length<6)throw Error('Код слишком короткий — введите цифры штрихкода')
 const res=await fetch(api+encodeURIComponent(barcode)+'.json?fields=product_name,brands,nutriments,quantity',{signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error('OpenFoodFacts временно недоступен. Попробуйте позже или введите вручную.')
 const data=await res.json()
 const product=data?.product
 if(data?.status!==1||!product)throw Error('Продукт с таким штрихкодом не найден в OpenFoodFacts')
 const n=product.nutriments||{}
 let kcal=num(n['energy-kcal_100g']??n['energy-kcal'])
 if(!kcal){const kj=num(n['energy-kj_100g']??n['energy_100g']);if(kj)kcal=kj/4.184}
 const protein=num(n.proteins_100g),fat=num(n.fat_100g),carbs=num(n.carbohydrates_100g),fiber=num(n.fiber_100g)
 if(!kcal&&!protein&&!fat&&!carbs)throw Error('В базе нет КБЖУ для этого продукта — опишите его текстом или вручную')
 const brand=typeof product.brands==='string'?product.brands.split(',')[0].trim():''
 const title=typeof product.product_name==='string'?product.product_name.trim():''
 const name=[brand,title].filter(Boolean).join(' ')||`Продукт ${barcode}`
 return {dish_name:name,items:[{name,grams:100,kcal:r1(kcal),protein:r1(protein),fat:r1(fat),carbs:r1(carbs),fiber:r1(fiber)}],confidence_note:'Данные OpenFoodFacts на 100 г. Поправьте вес порции при необходимости.'}
}
