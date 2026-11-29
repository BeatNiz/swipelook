// Stable sample identifiers are shared by saved outfits, backups, and the offline cache.
const samples = [
 ['dress-demo','dresses',"Vestido azul noche"], ['top-1','tops',"Blazer a cuadros"], ['top-2','tops',"Cárdigan terracota"], ['top-3','tops',"Camisa azul cielo"],
 ['bottom-1','bottoms',"Falda de pliegues"], ['bottom-2','bottoms',"Jeans azules"], ['bottom-3','bottoms',"Minifalda negra"],
 ['shoe-1','shoes',"Zapatos de satén"], ['shoe-2','shoes',"Tenis amarillos"], ['shoe-3','shoes',"Botines marfil"],
 ['coat','coats',"Abrigo mandarina"], ['socks','socks',"Calcetines oscuros"], ['bag','bags',"Bolso dorado"],
 ['shades','glasses',"Gafas de sol negras"], ['scarf','accessories',"Estola de encaje"], ['blouse-demo','blouses',"Blusa floral amarilla"],
 ['jacket','jackets',"Chamarra azul marino"], ['vest','vests',"Chaleco verde botella"], ['pearls','necklaces',"Collar negro y dorado"], ['beret','hats',"Boina granate"]
];
export const catalog = samples.map(([id,category,name])=>({id,category,name,image:'wardrobe/'+id+'.webp'}));
const byId = new Map(catalog.map(item=>[item.id,item]));
export const catalogImages = new Set(catalog.map(item=>item.image));

export function refreshSample(item) {
  const sample = byId.get(item.id);
  const original = 'art/'+(item.id==='blouse-demo'?'top-3':item.id)+'.svg';
  if (!sample || item.image!==original) return item;
  return {...item,name:sample.name,image:sample.image};
}
