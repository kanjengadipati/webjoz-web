"use client";

import React, { createContext, useContext } from "react";

export interface ImageContextValue {
  siteId?: string;
  industryId?: string;
  archetype?: string;
  language?: string;
}

const ImageContext = createContext<ImageContextValue>({});

export function ImageContextProvider({
  value,
  children,
}: {
  value: ImageContextValue;
  children: React.ReactNode;
}) {
  return <ImageContext.Provider value={value}>{children}</ImageContext.Provider>;
}

export function useImageContext(): ImageContextValue {
  return useContext(ImageContext);
}
