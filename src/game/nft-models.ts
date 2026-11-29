import { nftLocation, type Nft } from "./nft";
import model0 from "@/assets/models/nfts/featured-0.glb.asset.json";
import model1 from "@/assets/models/nfts/featured-1.glb.asset.json";
import model3 from "@/assets/models/nfts/featured-3.glb.asset.json";
import model4 from "@/assets/models/nfts/featured-4.glb.asset.json";
import model5 from "@/assets/models/nfts/featured-5.glb.asset.json";
import model6 from "@/assets/models/nfts/featured-6.glb.asset.json";
import model7 from "@/assets/models/nfts/featured-7.glb.asset.json";
import model8 from "@/assets/models/nfts/featured-8.glb.asset.json";
import model9 from "@/assets/models/nfts/featured-9.glb.asset.json";
import model10 from "@/assets/models/nfts/featured-10.glb.asset.json";
import model11 from "@/assets/models/nfts/featured-11.glb.asset.json";
import model12 from "@/assets/models/nfts/featured-12.glb.asset.json";
import model13 from "@/assets/models/nfts/featured-13.glb.asset.json";
import model14 from "@/assets/models/nfts/featured-14.glb.asset.json";
import model15 from "@/assets/models/nfts/featured-15.glb.asset.json";
import model16 from "@/assets/models/nfts/featured-16.glb.asset.json";
import model17 from "@/assets/models/nfts/featured-17.glb.asset.json";
import model18 from "@/assets/models/nfts/featured-18.glb.asset.json";
import model19 from "@/assets/models/nfts/featured-19.glb.asset.json";
import model20 from "@/assets/models/nfts/featured-20.glb.asset.json";

// Optimized copies of user-supplied NFT models; no substitute artwork.
export const FEATURED_MODELS: Record<string, string> = {
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925235797409136830": model0.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925234697897509014": model1.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925231399362626036": model3.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925237996432392292": model4.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925236896920764516": model5.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925244593502159048": model6.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925247892037043176": model7.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925250091060297858": model8.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925233598385881388": model9.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925253389595181256": model10.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925229200339370384": model11.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925255588618436708": model12.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925246792525414500": model13.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925256688130064484": model14.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925254489106808932": model15.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925252290083553379": model16.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925232498874253512": model17.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925230299850998360": model18.url,
  "https://opensea.io/item/ethereum/0x495f947276749ce646f68ac8c248420045cb7b5e/43623865844705828108714916222055076404597289653878477427013925228100827742308": model19.url,
  "https://opensea.io/item/polygon/0x2953399124f0cbb46d2cbacd8a89cf0599974963/43623865844705828108714916222055076404597289653878477427013925248991548670052": model20.url,
};

/** Gallery that never empties: every featured item from local data, enriched by live OpenSea names when they arrive. */
export function mergeGallery(urls: string[], models: Record<string, string>, live: Nft[] = []): Nft[] {
  const byUrl = new Map(live.map((n) => [n.url, n]));
  return urls.flatMap((url, i) => {
    const loc = nftLocation(url);
    if (!loc) return [];
    const l = byUrl.get(url);
    return [{ ...loc, url, name: l?.name || `Memexcorp #${i + 1}`, image: l?.image ?? "", model: models[url] || l?.model || "" }];
  });
}
