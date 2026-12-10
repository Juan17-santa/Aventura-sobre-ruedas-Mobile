import type { ShopCatalogItem } from './shop-types';

export const accessoryItems: readonly ShopCatalogItem[] = [
    {
        id: 'accessories:sport-antenna',
        category: 'accessories',
        name: 'Antena deportiva',
        description: 'Accesorio exterior de silueta compacta.',
        price: 300,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'radio-outline', color: '#c5d1dc' },
    },
    {
        id: 'accessories:decorative-protector',
        category: 'accessories',
        name: 'Protector decorativo',
        description: 'Detalle protector de estilo aventurero.',
        price: 450,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'shield-outline', color: '#a1c397' },
    },
    {
        id: 'accessories:underglow',
        category: 'accessories',
        name: 'Luces inferiores decorativas',
        description: 'Representación visual de iluminación inferior.',
        price: 600,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'flashlight-outline', color: '#8ecbff' },
    },
    {
        id: 'accessories:sport-spoiler',
        category: 'accessories',
        name: 'Alerón deportivo',
        description: 'Silueta ligera de un alerón deportivo.',
        price: 800,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'car-sport-outline', color: '#ec8989' },
    },
    {
        id: 'accessories:aero-kit',
        category: 'accessories',
        name: 'Kit aerodinámico',
        description: 'Conjunto visual de piezas aerodinámicas.',
        price: 1000,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'construct-outline', color: '#c3a4ed' },
    },
];
