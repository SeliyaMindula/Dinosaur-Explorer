import React, { useEffect } from 'react';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import { useWorldState, WorldStore } from '../worldStore';
import { getDinosaur } from '../../../lib/dinosaurs';
import { HABITATS } from '../worldConfig';
import { palette, fonts } from '../../../theme';

interface HudProps {
  store: WorldStore;
  touch: boolean;
  onInspect: () => void;
  onMenu: () => void;
}

/** Minimal exploration HUD: crosshair, discovery prompt, progress and menu. */
const Hud: React.FC<HudProps> = ({ store, touch, onInspect, onMenu }) => {
  const nearby = useWorldState(store, (s) => s.nearby);
  const discovered = useWorldState(store, (s) => s.discovered);
  const dino = nearby ? getDinosaur(nearby.slug) : undefined;
  const total = HABITATS.length;
  const notice = useWorldState(store, (s) => s.notice);
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => store.set({ notice: null }), 6000);
    return () => window.clearTimeout(t);
  }, [notice, store]);

  return (
    <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* Crosshair */}
      {!touch && (
        <Box aria-hidden sx={{ position: 'absolute', left: '50%', top: '50%', width: 4, height: 4, ml: '-2px', mt: '-2px', borderRadius: '50%', backgroundColor: alpha(palette.bone, nearby ? 0.95 : 0.55), boxShadow: nearby ? `0 0 0 6px ${alpha(palette.gold, 0.25)}` : 'none', transition: 'box-shadow 0.2s' }} />
      )}

      {/* Top bar */}
      <Box sx={{ position: 'absolute', top: 16, left: 16, right: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box sx={{ px: 1.5, py: 1, borderRadius: 1, backgroundColor: alpha(palette.midnight, 0.45), backdropFilter: 'blur(8px)' }}>
          <Typography variant="overline" sx={{ color: palette.goldSoft, lineHeight: 1.2, display: 'block' }}>
            Prehistoric Forest
          </Typography>
          <Typography variant="caption" color="text.secondary" aria-live="polite">
            Species discovered: {discovered.length} / {total}
          </Typography>
        </Box>
        <Tooltip title="Menu (Esc)">
          <IconButton aria-label="Open menu" onClick={onMenu} sx={{ pointerEvents: 'auto', color: palette.bone, backgroundColor: alpha(palette.midnight, 0.45), '&:hover': { backgroundColor: alpha(palette.midnight, 0.7) } }}>
            <MenuIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {notice && (
        <Box role="status" aria-live="polite" sx={{ position: 'absolute', top: 76, left: '50%', transform: 'translateX(-50%)', px: 2, py: 1, borderRadius: 1, maxWidth: '90%', textAlign: 'center', backgroundColor: alpha(palette.midnight, 0.7), backdropFilter: 'blur(8px)' }}>
          <Typography variant="caption" sx={{ color: palette.bone }}>
            {notice}
          </Typography>
        </Box>
      )}

      {/* Discovery prompt */}
      {dino && (
        <Box
          role="status"
          aria-live="polite"
          sx={{
            position: 'absolute',
            left: '50%',
            top: touch ? '18%' : '58%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            animation: 'hudIn 0.35s ease-out',
            '@keyframes hudIn': { from: { opacity: 0, transform: 'translate(-50%, 6px)' }, to: { opacity: 1, transform: 'translate(-50%, 0)' } },
          }}
        >
          <Typography sx={{ fontFamily: fonts.display, fontSize: '1.6rem', textShadow: '0 2px 12px rgba(0,0,0,0.6)' }}>{dino.name}</Typography>
          {touch ? (
            <Button variant="contained" size="small" onClick={onInspect} sx={{ pointerEvents: 'auto', mt: 1 }}>
              Inspect
            </Button>
          ) : (
            <Typography variant="body2" sx={{ color: alpha(palette.bone, 0.85), textShadow: '0 1px 8px rgba(0,0,0,0.7)' }}>
              <Box component="kbd" sx={{ px: 0.75, py: 0.1, mr: 0.75, border: `1px solid ${alpha(palette.bone, 0.5)}`, borderRadius: 0.5, fontFamily: 'inherit', fontSize: '0.8rem' }}>
                E
              </Box>
              Inspect
            </Typography>
          )}
        </Box>
      )}

      {/* Controls hint (desktop) */}
      {!touch && (
        <Typography variant="caption" sx={{ position: 'absolute', left: 16, bottom: 14, color: alpha(palette.bone, 0.5) }}>
          WASD move · Mouse look · Shift sprint · Space jump · E inspect · Esc menu
        </Typography>
      )}
    </Box>
  );
};

export default Hud;
