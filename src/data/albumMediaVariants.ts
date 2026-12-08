// Display-size derivatives only; original album files remain available as fallbacks.
export interface AlbumImageVariants { width: number; variants: { file: string; width: number }[]; }
export const ALBUM_IMAGE_VARIANTS: Readonly<Record<string, AlbumImageVariants>> = {
  "8mm sky-finders keepers.webp": {
    "width": 4000,
    "variants": [
      {
        "file": "optimized/cover-f28aaa539a99-384.webp",
        "width": 384
      },
      {
        "file": "optimized/cover-3fd809206e95-768.webp",
        "width": 768
      },
      {
        "file": "optimized/cover-f2c8016393db-1280.webp",
        "width": 1280
      },
      {
        "file": "optimized/cover-bf6ce1284fe1-1600.webp",
        "width": 1600
      }
    ]
  },
  "Cocteau Twins-Heaven Or Las Vegas.webp": {
    "width": 4000,
    "variants": [
      {
        "file": "optimized/cover-079b5418bf97-384.webp",
        "width": 384
      },
      {
        "file": "optimized/cover-2b87a8c60783-768.webp",
        "width": 768
      },
      {
        "file": "optimized/cover-eb01c19765f5-1280.webp",
        "width": 1280
      },
      {
        "file": "optimized/cover-597dd6dafd96-1600.webp",
        "width": 1600
      }
    ]
  },
  "Molchat Doma-С Крыш Наших Домов.webp": {
    "width": 1400,
    "variants": [
      {
        "file": "optimized/cover-4c2b50dec55a-384.webp",
        "width": 384
      },
      {
        "file": "optimized/cover-261607e53e48-768.webp",
        "width": 768
      }
    ]
  },
  "Molchat Doma-Этажи.webp": {
    "width": 1400,
    "variants": [
      {
        "file": "optimized/cover-11aa5570e264-384.webp",
        "width": 384
      },
      {
        "file": "optimized/cover-83d213f15ef5-768.webp",
        "width": 768
      }
    ]
  },
  "久石让-魔法公主.webp": {
    "width": 2824,
    "variants": [
      {
        "file": "optimized/cover-d41d3bf394dd-384.webp",
        "width": 384
      },
      {
        "file": "optimized/cover-10eda2dbcbe7-768.webp",
        "width": 768
      },
      {
        "file": "optimized/cover-ac7786f9dcd0-1280.webp",
        "width": 1280
      },
      {
        "file": "optimized/cover-7c692b578235-1600.webp",
        "width": 1600
      }
    ]
  }
};

export const ALBUM_VIDEO_VARIANTS: Readonly<Record<string, { file: string; poster: string }>> = {
  "Pink floyd-the wall.webm": {
    "file": "optimized/video-3f0e5f3dbc0c.mp4",
    "poster": "optimized/poster-3f0e5f3dbc0c.webp"
  },
  "pink floyd-the dark side of the moon.webm": {
    "file": "optimized/video-7434d5f05353.mp4",
    "poster": "optimized/poster-7434d5f05353.webp"
  }
};
