import { ImageIcon, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Artwork } from "./collection";

export function CollectionPanel({ slots, artworks, wingLabel, onSelect, onRetry }: {
  slots: number[];
  artworks: (Artwork | undefined)[];
  wingLabel: string;
  onSelect: (id: number) => void;
  onRetry: () => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="mb-5 flex items-center justify-between gap-2">
        <div><p className="text-xs font-semibold text-primary">MEMEXCORP / POLYGON</p><h2 className="mt-1 text-xl font-semibold">{wingLabel} collection</h2></div>
        <Button size="icon" variant="ghost" onClick={onRetry} title="Retry artwork loading" aria-label="Retry artwork loading"><RefreshCw /></Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {slots.map((id, index) => {
          const art = artworks[index];
          return <Button key={id} variant="ghost" className="h-auto min-w-0 flex-col items-stretch gap-0 overflow-hidden border border-border p-0 text-left" onClick={() => onSelect(id)} aria-label={`View ${art?.name ?? `MEMEXCORP #${id}`}`}>
            <div className="flex aspect-square items-center justify-center bg-secondary">
              {art?.image ? <img src={art.image} alt={art.name} className="size-full object-contain" /> : <ImageIcon className="size-6 text-muted-foreground" />}
            </div>
            <div className="min-w-0 px-2.5 py-3"><p className="truncate text-xs font-semibold">{art?.name ?? `MEMEXCORP #${id}`}</p><p className="mt-1 text-[10px] text-muted-foreground">TOKEN #{id}</p></div>
          </Button>;
        })}
      </div>
    </div>
  );
}