import type { ShopCatalogItem } from './shop-types';

export const lightItems: readonly ShopCatalogItem[] = [
    {
        id: 'lights:original',
        category: 'lights',
        name: 'Originales',
        description: 'Conserva la iluminación predeterminada.',
        price: 0,
        initiallyAvailable: true,
        initiallyOwned: true,
        visual: { type: 'icon', name: 'refresh-outline', color: '#e8d9c7' },
    },
    {
        id: 'lights:cold-white',
        category: 'lights',
        name: 'Blanco frío',
        description: 'Luz blanca de tono frío.',
        price: 200,
        initiallyAvailable: true,
        visual: { type: 'swatch', color: '#e8f4ff' },
    },
    {
        id: 'lights:ice-blue',
        category: 'lights',
        name: 'Azul hielo',
        description: 'Luz azul clara de apariencia fresca.',
        price: 350,
        initiallyAvailable: true,
        visual: { type: 'swatch', color: '#78cfff' },
    },
    {
        id: 'lights:amber',
        category: 'lights',
        name: 'Ámbar',
        description: 'Luz cálida de tono ámbar.',
        price: 500,
        initiallyAvailable: true,
        visual: { type: 'swatch', color: '#ffb547' },
    },
];
