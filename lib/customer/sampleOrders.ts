/* Sample orders for design review on the protected review build only (see isSampleOrdersEnabled).
   Real shop products and photos; no payment, customer or order rows exist for them. */
import type {AccountOrder} from './accountDataContract';
export const SAMPLE_IMAGES={
 a:'https://i.etsystatic.com/54033853/r/il/eb4fff/7028709518/il_fullxfull.7028709518_ceou.jpg',
 b:'https://i.etsystatic.com/54033853/r/il/99afc2/6791380453/il_fullxfull.6791380453_shyu.jpg',
 c:'https://i.etsystatic.com/54033853/r/il/3924b5/6997775874/il_fullxfull.6997775874_nmgg.jpg',
 d:'https://i.etsystatic.com/54033853/r/il/b21f91/6755212548/il_fullxfull.6755212548_4dne.jpg',
 e:'https://i.etsystatic.com/54033853/r/il/7ee0de/7026838771/il_fullxfull.7026838771_rwq7.jpg',
};
export const SAMPLE_ORDERS:AccountOrder[]=[
 {order_number:'SAMPLE-0002',kind:'sample',status:'paid',currency:'EUR',total_minor:61200,refunded_minor:0,shipping_minor:1900,remote_minor:0,handling_minor:0,extras:[],created_at:'2026-12-02T10:00:00Z',paid_at:'2026-12-02T10:02:00Z',
  shipping_method:'standard',country_code:'ES',
  progress:{stage:'in_production',carrier:null,tracking_number:null,updated_at:'2026-12-04T09:00:00Z'},lines:[
   {title:'Silver Metallic Dress Costume for Stage',option:'Full look',color:'Silver',size:'M',quantity:1,line_minor:41200,image:SAMPLE_IMAGES.a},
   {title:'Silver Rave Outfit With Skirt',option:'Top + skirt',color:'Silver',size:'M',quantity:1,line_minor:18100,image:SAMPLE_IMAGES.d}]},
 {order_number:'SAMPLE-0001',kind:'sample',status:'partially_refunded',currency:'EUR',total_minor:28650,refunded_minor:4000,shipping_minor:3200,remote_minor:0,handling_minor:0,extras:[{label:'Gift box',quantity:1,amount_minor:800}],created_at:'2026-11-14T10:00:00Z',paid_at:'2026-11-14T10:03:00Z',
  shipping_method:'express',country_code:'FR',
  progress:{stage:'shipped',carrier:'ukrposhta',tracking_number:'RR123456785UA',updated_at:'2026-11-21T15:30:00Z'},lines:[
   {title:'Silver Futuristic Armor Costume for Stage',option:'Top + skirt',color:'Silver',size:'S',quantity:1,line_minor:24650,image:SAMPLE_IMAGES.c}]},
];
