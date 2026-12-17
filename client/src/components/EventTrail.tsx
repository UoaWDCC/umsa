import trail from "../assets/decor/trail.svg";

export default function EventTrail({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
      style={{
        backgroundImage: `url("${trail}")`,
        backgroundSize: "69.2% auto",
        backgroundPosition: "40% top",
        backgroundRepeat: "repeat-y",
      }}
    />
  );
}
