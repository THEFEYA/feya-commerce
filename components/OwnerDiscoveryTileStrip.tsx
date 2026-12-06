'use client';

import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {StorefrontCarousel} from '@/components/StorefrontCarousel';
import type {DiscoveryHubTile} from '@/config/discoveryHubs';

export function OwnerDiscoveryTileStrip({tiles}:{tiles:readonly DiscoveryHubTile[]}) {
  return <StorefrontCarousel label="collections or styles" variant="categories" count={tiles.length} interval={3000}>
    {tiles.map((tile, index) => <Link key={tile.code} href={tile.href} prefetch={false} aria-label={tile.label}
      onClick={event => {
        if (tile.role !== 'filter' || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const url = new URL(tile.href, window.location.origin);
        if (url.pathname !== window.location.pathname) return;
        event.preventDefault();
        if (url.href !== window.location.href) window.history.pushState(null, '', url.href);
        document.getElementById('hub-products')?.scrollIntoView({block:'start'});
      }}
      className="group relative block aspect-square overflow-hidden rounded-xl border border-[#bc9e6d40] bg-[#211d1e] hover:border-[#c5a66c]">
      <Image src={tile.imageUrl} alt={tile.imageAlt} fill sizes="(max-width:639px) 42vw, (max-width:1023px) 25vw, (max-width:1480px) 16vw, 220px"
        loading={index < 2 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'}
        style={{objectFit:'cover',objectPosition:tile.imagePosition ?? '50% 22%'}}/>
      <span className="absolute inset-x-0 bottom-0 flex min-h-11 items-end justify-between gap-1 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pt-7 pb-2.5 text-[#fff5e3]">
        <span className="font-tall text-[clamp(18px,1.5vw,24px)] leading-tight">{tile.label}</span>
        <ArrowUpRight size={14} aria-hidden="true" className="mb-1 shrink-0 text-[#e1c48b]"/>
      </span>
    </Link>)}
  </StorefrontCarousel>;
}
