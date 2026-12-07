import {formatMinor, type PaymentCurrency} from './payments/marketMoney.ts';

// Keep the international store in English. Regional buyers can read this alongside the selected offer.
const variants: Record<string, [string, string]> = {
  'Full Set':['Conjunto completo','Teljes szett'], 'Full Set x1':['Un conjunto completo','Egy teljes szett'],
  'Full Set (New Horns)':['Conjunto completo con el nuevo diseño de cuernos','Teljes szett az új szarvdísszel'],
  'Full Set — 1 Leg Cover':['Conjunto completo con una sola pieza para la pierna','Teljes szett egyetlen lábszárdísszel'],
  'Paired Set':['Conjunto para dos personas','Páros szett'], "Women's Outfit":['Conjunto de mujer','Női szett'],
  'Brown Suspenders':['Tirantes marrones','Barna nadrágtartó'], 'Vegan Leather Harness':['Arnés de material sintético','Szintetikus anyagú testhám'],
  'Horns (Old)':['Tocado de cuernos, diseño original','Szarvas fejdísz, eredeti változat'], 'Top + Skirt':['Top y falda','Felső és szoknya'],
  'Both Shoulders':['Dos hombreras de vestuario','Két jelmezválldísz'], 'Pair of Arm Pieces':['Dos piezas para los brazos','Egy pár alkarvédő jelmezhez'],
  'Harness':['Arnés de vestuario','Jelmezhám'],
};

export function regionalBuyerInformation(country: 'MX'|'HU', variant: string, unitMinor: number, currency: PaymentCurrency) {
  const es = country === 'MX';
  const label = variants[variant]?.[es ? 0 : 1] ?? variant;
  const price = formatMinor(unitMinor, currency, es ? 'es-MX' : 'hu-HU');
  return es ? {
    lang:'es-MX', title:'Información del producto en español',
    details:`Variante seleccionada: ${label}. Precio de esta variante: ${price} ${currency}. Producto hecho a mano en Ucrania e importado para su entrega en México.`,
    terms:'Pago, envío y devoluciones en México', url:'/mx/compra.html',
  } : {
    lang:'hu', title:'Termékinformáció magyarul',
    details:`Kiválasztott változat: ${label}. A változat ára: ${price}. Kézzel készült Ukrajnában.`,
    terms:'Fizetés, szállítás és visszaküldés Magyarországon', url:'/hu/vasarlas.html',
  };
}
