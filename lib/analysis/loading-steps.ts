export const analysisLoadingSteps = [
  {
    label: "Scanning repository",
    description: "Validating the URL, checking access, and loading repository metadata."
  },
  {
    label: "Selecting evidence",
    description: "Reading the README, manifests, config files, and high-signal source entry points."
  },
  {
    label: "Mapping architecture",
    description: "Grouping modules, entry points, runtime targets, and relationship signals."
  },
  {
    label: "Drafting onboarding",
    description: "Preparing setup guidance, reading order, verification steps, and pitfalls."
  },
  {
    label: "Assembling workspace",
    description: "Finalizing the structured analysis and rendering the onboarding dashboard."
  }
] as const;
