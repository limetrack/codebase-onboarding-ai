"use client";

import { useState } from "react";
import KeyRounded from "@mui/icons-material/KeyRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import { IconButton, InputAdornment, TextField, type TextFieldProps, Tooltip } from "@mui/material";

type GitHubTokenFieldProps = {
  value: string;
  onChange: (value: string) => void;
  helperText?: string;
} & Omit<TextFieldProps, "value" | "onChange" | "type">;

export function GitHubTokenField({ value, onChange, helperText, ...props }: GitHubTokenFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      {...props}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      type={isVisible ? "text" : "password"}
      helperText={helperText}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <KeyRounded sx={{ color: "text.secondary" }} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <Tooltip title={isVisible ? "Hide token" : "Show token"}>
                <IconButton edge="end" type="button" onClick={() => setIsVisible((currentValue) => !currentValue)} tabIndex={-1}>
                  {isVisible ? <VisibilityOffRounded /> : <VisibilityRounded />}
                </IconButton>
              </Tooltip>
            </InputAdornment>
          )
        }
      }}
    />
  );
}
