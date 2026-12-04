export const instant = false;

import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowUpRight,ClipboardCheck,LayoutGrid,PackageSearch,ShieldCheck} from 'lucide-react';
import {Header} from '@/components/Header';
import {Footer} from '@/components/Footer';
import {SEARCH_OWNER_ROUTES} from '@/config/searchOwnerRoutes';
import {ARCHIVED_COLLECTIONS} from '@/config/collectionArchive';

/** Preview deployment review directory, never a live duplicate catalog or
 * public marketing route. The existing Search Release remains authoritative. */
export const metadata:Metadata={
  title:'TheFEYA · Owner Site Review',
  description:'Unlisted owner-only checklist of existing pages and checkout/contact proposals.',
  robots:{index:false,follow:false,nocache:true,noarchive:true},
};

const approved=[
  ['Shoulder Armor','/collections/shoulder-armor','Дизайн согласован'],
  ['Cyberpunk Outfits','/collections/cyberpunk-outfits','Согласованы четыре подборки и обновлённый баннер'],
  ['Festival Outfits','/collections/festival-outfits','Дизайн согласован'],
  ['Stage & Performance','/collections/performance-costumes','Страница полностью одобрена 4 декабря 2026 года'],
  ['Rave Outfits','/collections/rave-outfits','Согласовано с обновлённым баннером в сине-фиолетовом свете'],
  ['Rave Tops','/collections/rave-tops','Дизайн согласован'],
  ['Showgirl Costumes','/collections/showgirl-costumes','Дизайн согласован'],
  ['Men’s Chest Harnesses','/collections/mens-chest-harnesses','Дизайн согласован'],
  ['Burning Man Outfits','/collections/burning-man-outfits','Дизайн согласован'],
  ['Festival Skirts','/collections/festival-skirts','Страница полностью одобрена 4 декабря 2026 года'],
  ['Costume Headpieces','/collections/costume-headpieces','Дизайн согласован'],
  ['Costume Masks','/collections/costume-masks','Дизайн согласован'],
  ['Carnival Costumes','/collections/carnival-costumes','Дизайн согласован'],
  ['EDC Outfits','/collections/edc-outfits','Дизайн согласован'],
  ['Men’s Rave Outfits','/collections/mens-rave-outfits','Дизайн согласован'],
  ['Go-Go Dancer Outfits','/collections/go-go-dancer-outfits','Согласованы обновлённые обложки под каталогом. Визуальная коллекция, SEO HOLD'],
  ['Cosplay Costumes','/collections/cosplay-costumes','Страница полностью одобрена 4 декабря 2026 года'],
  ['Costume Bodysuits','/collections/bodysuits','Страница полностью одобрена 4 декабря 2026 года'],
] as const;
const visualReview=[] as const;
// Only the existing published collection routes have a live comparison.
const liveCollections=[...approved,...visualReview]
  .filter(([,href])=>SEARCH_OWNER_ROUTES.some(route=>route.currentPath===href))
  .map(([name,href])=>[name,href,'Действующая версия сайта'] as const);
const hubReview=[
  ['Events & Performance','/events-performance','Будущий редизайн тематического раздела'],
  ['Style','/style','Будущий редизайн обзора стилей'],
  ['All Collections','/collections','Будущий редизайн каталога коллекций'],
] as const;
const current=[
  ['Главная','/'],['Все коллекции','/collections'],['Каталог с фильтрами','/shop'],
  ['О студии','/about'],['Размеры','/size-guide'],['Уход за изделиями','/care'],
  ['Условия доставки','/shipping'],['Возвраты','/returns'],['Контакты','/contact'],
  ['Политика приватности','/privacy'],['Условия сайта','/terms'],
] as const;
const proposals=[
  ['Корзина — визуальная концепция','/checkout-review','Вид товара, выбор Standard/Express, €5 за дополнительный листинг и структура итогов. Только предпросмотр.'],
  ['Доставка — новая редакция','/shipping-review','Условия €19/€35, приоритет изготовления, Nova Post по выбору магазина, сроки и доплаты. Не опубликовано на основном сайте.'],
  ['Контакты — новый дизайн','/contact-review','Адаптивные контакты, ссылки помощи и корректное представление Seller Online. Не опубликовано на основном сайте.'],
] as const;

function Links({data,live=false}:{data:readonly (readonly [string,string,string?])[];live?:boolean}){
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {data.map(([name,href,description])=><Link key={href} href={live?`https://thefeya.com${href}`:href}
      target={live?'_blank':undefined} rel={live?'noopener noreferrer':undefined}
      className="group flex min-w-0 items-start justify-between gap-4 rounded-[12px] border border-[rgba(216,214,211,.16)] bg-[rgba(255,255,255,.025)] p-5 transition-colors hover:border-[rgba(212,178,106,.55)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4b26a]">
      <span className="min-w-0">
        <span className="block text-[16px] font-medium text-[#f7f3ec] group-hover:text-[#e8ca87]">{name}</span>
        {description&&<span className="mt-2 block text-[12px] leading-5 text-[var(--bone-dim)]">{description}</span>}
      </span>
      <ArrowUpRight size={18} className="mt-1 shrink-0 text-[#d4b26a]" aria-hidden="true"/>
    </Link>)}
  </div>;
}

export default function OwnerSiteReviewPage(){
  if(process.env.VERCEL_ENV!=='preview'&&process.env.NODE_ENV==='production')notFound();
  return <main className="visual-commerce-shell relative min-h-screen">
    <Header/>
    <section className="container-feya pt-32 pb-9 sm:pt-36 lg:pt-44 lg:pb-14">
      <p className="eyebrow-gold">TheFEYA · Owner visual review</p>
      <h1 className="visual-display mt-4 text-[clamp(46px,6vw,84px)] font-medium leading-[.97] tracking-[-.045em] text-[#f7f3ec]">
        Проверка магазина
      </h1>
      <p className="mt-5 max-w-3xl text-[15px] leading-7 text-[var(--bone-dim)]">
        Открой страницы по очереди на компьютере и телефоне. Списки коллекций и тематических разделов открывают именно эту Preview-сборку. Действующий магазин и проекты других разделов находятся ниже.
      </p>
    </section>

    <section className="container-feya pb-16 lg:pb-24">
      <div className="rounded-xl border border-[rgba(212,178,106,.25)] bg-[rgba(212,178,106,.045)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck size={20} className="mt-1 shrink-0 text-[#d4b26a]" aria-hidden="true"/>
          <p className="text-[13px] leading-6 text-[#e3dcca]">
            Этот служебный обзор не меняет Search Release, индексацию, цены, ассортимент, оплату или условия доставки. Согласование дизайна не означает, что конкретная версия уже опубликована.
          </p>
        </div>
      </div>

      <div className="mt-12">
        <div className="mb-5 flex items-center gap-3">
          <LayoutGrid size={22} className="text-[#d4b26a]" aria-hidden="true"/>
          <div><h2 className="text-[25px] font-medium text-[#f7f3ec]">{approved.length} согласованных коллекций</h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--bone-dim)]">Открывается текущая сборка Preview; сохраняем утверждённый дизайн.</p></div>
        </div>
        <p className="mb-5 text-sm"><Link href="/home-design-preview#home-collection-heading" className="text-[#e8ca87] underline underline-offset-4">Утверждённая карусель на главной</Link></p>
        <Links data={approved}/>
      </div>

      {visualReview.length>0&&<div className="mt-14">
        <h2 className="mb-5 text-[25px] font-medium text-[#f7f3ec]">Коллекции на визуальную доработку ({visualReview.length})</h2>
        <Links data={visualReview}/>
      </div>}

      {ARCHIVED_COLLECTIONS.length>0&&<div className="mt-14">
        <h2 className="mb-4 text-[25px] font-medium text-[#f7f3ec]">Архив коллекций ({ARCHIVED_COLLECTIONS.length})</h2>
        {ARCHIVED_COLLECTIONS.map(collection=><div key={collection.path} className="max-w-3xl">
          <h3 className="text-[16px] text-[#f7f3ec]">{collection.title}</h3>
          <p className="mt-1 text-[13px] leading-6 text-[var(--bone-dim)]">{collection.reason} {collection.reopenWhen}</p>
        </div>)}
      </div>}

      <div className="mt-14">
        <h2 className="mb-5 text-[25px] font-medium text-[#f7f3ec]">3 обзорных раздела — будущий редизайн</h2>
        <Links data={hubReview}/>
      </div>

      <div className="mt-14">
        <h2 className="mb-2 text-[25px] font-medium text-[#f7f3ec]">Сравнить с Production ({liveCollections.length})</h2>
        <p className="mb-5 text-[13px] leading-6 text-[var(--bone-dim)]">Открывается текущий thefeya.com, а не утверждённая Preview-версия.</p>
        <Links data={liveCollections} live/>
      </div>

      <div className="mt-14">
        <div className="mb-5 flex items-center gap-3">
          <PackageSearch size={22} className="text-[#d4b26a]" aria-hidden="true"/>
          <div><h2 className="text-[25px] font-medium text-[#f7f3ec]">Остальные страницы магазина</h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--bone-dim)]">Действующая версия thefeya.com: каталог, юридические разделы, размеры и поддержка.</p></div>
        </div>
        <Links data={current} live/>
      </div>

      <div className="mt-14">
        <div className="mb-5 flex items-center gap-3">
          <ClipboardCheck size={22} className="text-[#d4b26a]" aria-hidden="true"/>
          <div><h2 className="text-[25px] font-medium text-[#f7f3ec]">Предлагаемые изменения — на просмотр</h2>
            <p className="mt-1 text-[13px] leading-6 text-[var(--bone-dim)]">Это новые концепции на Preview-домене. В Production они не открываются.</p></div>
        </div>
        <Links data={proposals}/>
      </div>

      <div className="mt-12 border-t border-[rgba(216,214,211,.13)] pt-7">
        <p className="text-[13px] leading-6 text-[var(--bone-dim)]">
          После просмотра достаточно прислать названия страниц и конкретные пожелания. Исправления соберём отдельно, не изменяя все разделы одновременно.
        </p>
      </div>
    </section>
    <Footer/>
  </main>;
}
