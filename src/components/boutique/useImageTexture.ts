import { useEffect, useState } from "react";
import * as THREE from "three";

export function useImageTexture(url: string | undefined) {
  const [t, setT] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!url) return;
    let live = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      url,
      (tx) => {
        tx.colorSpace = THREE.SRGBColorSpace;
        if (live) setT(tx);
      },
      undefined,
      () => {},
    );
    return () => {
      live = false;
    };
  }, [url]);
  return t;
}
