import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  Card,
  CardContent,
  Avatar,
} from '@mui/material';
import { LogoutOutlined, PersonOutlined } from '@mui/icons-material';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/authSlice';
import { toast } from 'react-toastify';

const Dashboard = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const handleLogout = () => {
    dispatch(logout());
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        width: "100%",
        px: { xs: 2, sm: 3 },
        py: { xs: 4, sm: 0 },
      }}
    >
      <Paper
        elevation={3}
        sx={{
          padding: { xs: 3, sm: 4 },
          width: "100%",
          maxWidth: "800px",
        }}
      >
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
              mb: { xs: 3, sm: 4 },
              gap: { xs: 2, sm: 0 },
            }}
          >
            <Typography
              component="h1"
              variant="h4"
              sx={{ fontSize: { xs: '1.75rem', sm: '2.125rem' } }}
            >
              Dashboard
            </Typography>
            <Button
              variant="outlined"
              color="error"
              startIcon={<LogoutOutlined />}
              onClick={handleLogout}
              sx={{
                width: { xs: '100%', sm: 'auto' },
                py: { xs: 1.5, sm: 1 },
              }}
            >
              Logout
            </Button>
          </Box>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { xs: 'center', sm: 'center' },
                  gap: 2,
                  textAlign: { xs: 'center', sm: 'left' },
                }}
              >
                <Avatar
                  sx={{
                    width: { xs: 80, sm: 64 },
                    height: { xs: 80, sm: 64 },
                    bgcolor: 'primary.main',
                  }}
                >
                  <PersonOutlined fontSize="large" />
                </Avatar>
                <Box sx={{ flex: 1, width: { xs: '100%', sm: 'auto' } }}>
                  <Typography
                    variant="h5"
                    gutterBottom
                    sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}
                  >
                    Welcome, {user?.fullName || user?.username}!
                  </Typography>
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{
                      fontSize: { xs: '0.875rem', sm: '1rem' },
                      wordBreak: 'break-word',
                    }}
                  >
                    Email: {user?.email}
                  </Typography>
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
                  >
                    Username: {user?.username}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>

          <Box sx={{ mt: { xs: 3, sm: 4 } }}>
            <Typography
              variant="h6"
              gutterBottom
              sx={{ fontSize: { xs: '1.125rem', sm: '1.25rem' } }}
            >
              Account Information
            </Typography>
            <Typography
              variant="body1"
              paragraph
              sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
            >
              You are successfully logged in and viewing a protected page. This dashboard is only
              accessible to authenticated users.
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            >
              This is a demo authentication system built with ASP.NET Core and React.
            </Typography>
          </Box>
        </Paper>
      </Box>
  );
};

export default Dashboard;
