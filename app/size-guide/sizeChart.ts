// Body measurement ranges transcribed from the owner-approved chart
// public/editorial/about/feya-size-guide-approved-v1.png, inspected 2026-12-07.
// The shared listing gallery source is preserved as a reference. Do not infer
// men's XS or size-dependent height ranges: neither appears in that chart.
export const SIZE_CHART_SOURCE = '/editorial/about/feya-size-guide-approved-v1.png';
export const LISTING_CHART_SOURCE = 'https://i.etsystatic.com/54033853/r/il/378c8b/6230745105/il_fullxfull.6230745105_nt9f.jpg';
type Range = readonly [number,number];
export type ChartRow = {size:string;eu:number;uk?:number;us:number;chest:Range;waist:Range;hips:Range};

export const WOMEN: readonly ChartRow[] = [
  {size:'XS',eu:34,uk:6,us:2,chest:[78,82],waist:[62,66],hips:[86,90]},
  {size:'S',eu:36,uk:8,us:4,chest:[82,86],waist:[66,70],hips:[90,94]},
  {size:'M',eu:38,uk:10,us:6,chest:[86,90],waist:[70,74],hips:[94,98]},
  {size:'L',eu:40,uk:12,us:8,chest:[90,94],waist:[74,78],hips:[98,102]},
  {size:'XL',eu:42,uk:14,us:10,chest:[94,98],waist:[78,82],hips:[102,106]},
  {size:'XXL',eu:44,uk:16,us:12,chest:[98,102],waist:[82,86],hips:[106,110]},
  {size:'XXXL',eu:46,uk:18,us:14,chest:[102,106],waist:[86,90],hips:[110,114]},
];
export const MEN: readonly ChartRow[] = [
  {size:'S',eu:48,us:38,chest:[94,98],waist:[82,86],hips:[96,100]},
  {size:'M',eu:50,us:40,chest:[98,102],waist:[86,90],hips:[100,104]},
  {size:'L',eu:52,us:42,chest:[102,106],waist:[90,94],hips:[104,108]},
  {size:'XL',eu:54,us:44,chest:[106,110],waist:[94,98],hips:[108,112]},
  {size:'XXL',eu:56,us:46,chest:[110,114],waist:[98,102],hips:[112,116]},
  {size:'XXXL',eu:58,us:48,chest:[114,118],waist:[102,106],hips:[116,120]},
];
export const cmRange=(range:Range)=>range.join('–');
export const inchRange=(range:Range)=>range.map(n=>(n/2.54).toFixed(1)).join('–');
