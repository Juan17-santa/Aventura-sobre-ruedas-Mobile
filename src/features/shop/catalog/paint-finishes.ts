import type { ShopCatalogItem } from './shop-types';

export const paintFinishItems: readonly ShopCatalogItem[] = [
    {
        id: 'paint-finishes:original',
        category: 'paint-finishes',
        name: 'Original',
        description: 'Conserva el acabado predeterminado del vehículo.',
        price: 0,
        initiallyAvailable: true,
        initiallyOwned: true,
        visual: { type: 'icon', name: 'refresh-outline', color: '#e8d9c7' },
    },
    {
        id: 'paint-finishes:glossy',
        category: 'paint-finishes',
        name: 'Brillante',
        description: 'Acabado pulido con reflejos luminosos.',
        price: 300,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'sunny-outline', color: '#f7d36b' },
    },
    {
        id: 'paint-finishes:matte',
        category: 'paint-finishes',
        name: 'Mate',
        description: 'Superficie suave con reflejo discreto.',
        price: 450,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'ellipse-outline', color: '#9da3aa' },
    },
    {
        id: 'paint-finishes:metallic',
        category: 'paint-finishes',
        name: 'Metálico',
        description: 'Acabado con destellos de aspecto metálico.',
        price: 600,
        initiallyAvailable: true,
        visual: { type: 'icon', name: 'sparkles-outline', color: '#9cc9e8' },
    },
];
