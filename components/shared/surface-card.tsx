"use client";

import { Card, type CardProps } from "@mui/material";

export function SurfaceCard(props: CardProps) {
  return (
    <Card
      {...props}
      sx={[
        (theme) => ({
          position: "relative",
          overflow: "hidden",
          backdropFilter: "blur(14px)",
          backgroundColor:
            theme.palette.mode === "dark" ? "rgba(17, 28, 36, 0.82)" : "rgba(252, 251, 248, 0.9)"
        }),
        ...(Array.isArray(props.sx) ? props.sx : [props.sx])
      ]}
    />
  );
}
