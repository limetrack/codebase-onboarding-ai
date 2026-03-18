import PushPinOutlined from "@mui/icons-material/PushPinOutlined";
import { IconButton, Tooltip } from "@mui/material";
import type { NewPinnedInsight } from "@/types/pinned-insight";

type PinInsightButtonProps = {
  insight: NewPinnedInsight;
  onPin?: (insight: NewPinnedInsight) => void;
};

export function PinInsightButton({ insight, onPin }: PinInsightButtonProps) {
  if (!onPin) {
    return null;
  }

  return (
    <Tooltip title="Pin insight">
      <IconButton size="small" onClick={() => onPin(insight)}>
        <PushPinOutlined fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}
