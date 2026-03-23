// MatchDay - Search Active Context
// Shared state to let search screen hide the tab bar

import React, { createContext, useContext, useState } from 'react';

interface SearchActiveContextType {
    isSearchActive: boolean;
    setSearchActive: (active: boolean) => void;
}

const SearchActiveContext = createContext<SearchActiveContextType>({
    isSearchActive: false,
    setSearchActive: () => { },
});

export const useSearchActive = () => useContext(SearchActiveContext);

export const SearchActiveProvider = ({ children }: { children: React.ReactNode }) => {
    const [isSearchActive, setSearchActive] = useState(false);
    return (
        <SearchActiveContext.Provider value={{ isSearchActive, setSearchActive }}>
            {children}
        </SearchActiveContext.Provider>
    );
};
