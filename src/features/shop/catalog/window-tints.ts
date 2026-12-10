import type { ShopCatalogItem } from './shop-types';

export const windowTintItems: readonly ShopCatalogItem[] = [
    {
        id: 'window-tints:original',
        category: 'window-tints',
        name: 'Original',
        description: 'Conserva el aspecto original de los cristales.',
        price: 0,
        initiallyAvailable: true,
        initiallyOwned: true,
        visual: { type: 'icon', name: 'refresh-outline', color: '#e8d9c7' },
    },
    {
        id: 'window-tints:light',
        category: 'window-tints',
        name: 'Suave',
        description: 'Sutil tonalidad sobre el cristal.',
        price: 100,
        initiallyAvailable: true,
        visual: { type: 'swatch', color: '#a8d7dc' },
    },
    {
        id: 'window-tints:medium',
        category: 'window-tints',
        name: 'Intermedio',
        description: 'Tonalidad equilibrada para las ventanas.',
        price: 200,
        initiallyAvailable: true,
        visual: { type: 'swatch', color: '#5d8a99' },
    },
    {
        id: 'window-tints:dark',
        category: 'window-tints',
        name: 'Oscuro',
        description: 'Tonalidad oscura de aspecto marcado.',
        price: 300,
        initiallyAvailable: true,
        visual: { type: 'swatch', color: '#263d4a' },
    },
];
