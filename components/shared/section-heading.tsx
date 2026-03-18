import { Stack, Typography } from "@mui/material";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
};

export function SectionHeading({ eyebrow, title, description }: SectionHeadingProps) {
  return (
    <Stack spacing={1.5}>
      {eyebrow ? (
        <Typography variant="overline" color="primary.main">
          {eyebrow}
        </Typography>
      ) : null}
      <Typography variant="h2">{title}</Typography>
      {description ? (
        <Typography variant="subtitle1" color="text.secondary" maxWidth={760}>
          {description}
        </Typography>
      ) : null}
    </Stack>
  );
}
