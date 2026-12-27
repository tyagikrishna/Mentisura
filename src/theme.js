// Shared design tokens so every screen looks consistent.
export const ultraGlass = {
  background: "rgba(255, 255, 255, 0.4)",
  backdropFilter: "blur(30px)",
  WebkitBackdropFilter: "blur(30px)",
  border: "1px solid rgba(255, 255, 255, 0.6)",
  boxShadow: "0 30px 60px -12px rgba(15, 23, 42, 0.1)",
  borderRadius: "32px",
};

export const primaryButton = {
  padding: "18px",
  background: "linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)",
  color: "white",
  border: "none",
  borderRadius: "50px",
  fontWeight: "700",
  fontSize: "16px",
  cursor: "pointer",
};

export const gradientText = {
  background: "linear-gradient(135deg, #0F172A 0%, #0D9488 100%)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};
