import imagemTopo from "@/assets/children-with-love.webp.asset.json";

export function ImagemTopoCampanhas() {
  return (
    <div className="border-b border-border bg-card">
      <img
        src={imagemTopo.url}
        alt="Children with Love"
        width={1536}
        height={576}
        loading="eager"
        fetchPriority="high"
        className="mx-auto block h-auto w-full max-w-3xl"
      />
    </div>
  );
}