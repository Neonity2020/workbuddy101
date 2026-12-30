import React, { useState, useEffect, useRef } from "react";

type SearchInputProps = {
  placeholder?: string;
  onSearch: (query: string) => void;
  delay?: number; // debounce delay in ms, default 300
};

export const SearchInput: React.FC<SearchInputProps> = ({
  placeholder = "Search…",
  onSearch,
  delay = 300,
}) => {
  const [query, setQuery] = useState("");
  const timeoutRef = useRef<number | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);

    // Clear any pending timeout
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // Set new debounced timeout
    timeoutRef.current = window.setTimeout(() => {
      onSearch(value);
      timeoutRef.current = null;
    }, delay);
  };

  // Cleanup on unmount to avoid memory leaks
  useEffect(() => () => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  return (
    <input
      type="text"
      placeholder={placeholder}
      value={query}
      onChange={handleChange}
      style={{
        padding: "8px 12px",
        fontSize: "1rem",
        border: "1px solid #ccc",
        borderRadius: "4px",
        width: "100%",
        maxWidth: "400px",
      }}
    />
  );
};
