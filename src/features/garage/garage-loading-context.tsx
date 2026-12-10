import {
    createContext,
    useContext,
    useState,
    type ReactNode,
} from 'react';

type GarageLoadingContextValue = {
    garageReady: boolean;
    setGarageReady: (ready: boolean) => void;
};

const GarageLoadingContext =
    createContext<GarageLoadingContextValue | null>(null);

export function GarageLoadingProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [garageReady, setGarageReady] = useState(false);

    return (
        <GarageLoadingContext.Provider
            value={{ garageReady, setGarageReady }}
        >
            {children}
        </GarageLoadingContext.Provider>
    );
}

export function useGarageLoading() {
    const context = useContext(GarageLoadingContext);

    if (!context) {
        throw new Error(
            'useGarageLoading requiere GarageLoadingProvider'
        );
    }

    return context;
}