import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    primary: {
      main: '#ff4f00',
      light: '#ff7a3d',
      dark: '#c23c00',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#1d1f22',
    },
    background: {
      default: '#f4f5f6',
      paper: '#ffffff',
    },
    error: {
      main: '#c0281b',
    },
    success: {
      main: '#0b7a3b',
    },
    text: {
      primary: '#111111',
      secondary: '#5d6168',
    },
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    fontSize: 14,
    h1: { fontWeight: 600 },
    h2: { fontWeight: 600 },
    h3: { fontWeight: 600 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          borderRadius: 8,
          minHeight: 40,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
        variant: 'outlined',
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            fontWeight: 600,
            fontSize: 13,
            color: '#5d6168',
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
            backgroundColor: '#f4f5f6',
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: '1px solid #e9eaec',
          padding: '12px 14px',
          fontSize: 14,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 99,
          fontSize: 12,
          height: 24,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: '1px solid #e9eaec',
          boxShadow: 'none',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          border: 'none',
          borderRight: '1px solid #e9eaec',
        },
      },
    },
  },
})
