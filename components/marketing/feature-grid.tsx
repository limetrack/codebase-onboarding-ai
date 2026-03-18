"use client";

import { motion } from "framer-motion";
import AccountTreeRounded from "@mui/icons-material/AccountTreeRounded";
import BoltRounded from "@mui/icons-material/BoltRounded";
import ChatRounded from "@mui/icons-material/ChatRounded";
import SchemaRounded from "@mui/icons-material/SchemaRounded";
import { Box, Container, Grid, Stack, Typography } from "@mui/material";
import { SectionHeading } from "@/components/shared/section-heading";
import { SurfaceCard } from "@/components/shared/surface-card";

const features = [
  {
    icon: <BoltRounded color="primary" />,
    title: "Deeper repo understanding",
    description: "Pull GitHub metadata, recursive tree structure, README, workspace manifests, scripts, config files, and high-signal source entry files in one pass."
  },
  {
    icon: <AccountTreeRounded color="primary" />,
    title: "Architecture-first outputs",
    description: "Surface entry points, module boundaries, runtime model, config files, testing signals, and data or infrastructure clues instead of dumping a raw tree."
  },
  {
    icon: <SchemaRounded color="primary" />,
    title: "Detailed onboarding maps",
    description: "Guide developers through prerequisites, scripts, reading order, verification steps, and likely pitfalls with a calmer structure than a generic docs dump."
  },
  {
    icon: <ChatRounded color="primary" />,
    title: "Public and private repo support",
    description: "Analyze public repositories immediately, and unlock private repositories with an optional GitHub token stored only in the current browser session."
  }
];

export function FeatureGrid() {
  return (
    <Box id="features" sx={{ py: { xs: 8, md: 12 } }}>
      <Container maxWidth="lg">
        <Stack spacing={5}>
          <SectionHeading
            eyebrow="Product surface"
            title="A calm, structured onboarding workspace for codebases."
            description="The homepage now reflects the deeper analyzer: not just a summary, but a structured explanation of runtime shape, modules, scripts, configs, and onboarding decisions."
          />

          <Grid container spacing={3}>
            {features.map((feature, index) => (
              <Grid key={feature.title} size={{ xs: 12, sm: 6 }}>
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.4, delay: index * 0.08 }}
                  whileHover={{ y: -4 }}
                >
                  <SurfaceCard sx={{ p: 3.25, height: "100%" }}>
                    <Stack spacing={2.5}>
                      <Box
                        sx={(theme) => ({
                          width: 52,
                          height: 52,
                          display: "grid",
                          placeItems: "center",
                          borderRadius: 3,
                          backgroundColor: theme.palette.action.hover
                        })}
                      >
                        {feature.icon}
                      </Box>
                      <Typography variant="h4">{feature.title}</Typography>
                      <Typography color="text.secondary">{feature.description}</Typography>
                    </Stack>
                  </SurfaceCard>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Stack>
      </Container>
    </Box>
  );
}
