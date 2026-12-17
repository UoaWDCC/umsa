import trail from "../assets/event-trail.svg";

export default function EventTrail({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
      style={{
        backgroundImage: `url("${trail}")`,
        backgroundSize: "100% auto",
        backgroundPosition: "center top",
        backgroundRepeat: "repeat-y",
      }}
    />
  );
}
