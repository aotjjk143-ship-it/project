// Socket.io client
let socket;
let currentUserId;

function initSocket() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) return;

  currentUserId = user.id;
  socket = io('http://localhost:5000');

  socket.on('connect', () => {
    console.log('Connected to server');
    socket.emit('join', currentUserId);
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from server');
  });

  // Listen for new requests
  socket.on('new_request', (data) => {
    showNotification('New Request', `Someone requested your donation: ${data.donation.itemName}`);
    updateNotificationBadge();
  });

  // Listen for request accepted
  socket.on('request_accepted', (data) => {
    showNotification('Request Accepted', `Your request for ${data.donation.itemName} has been accepted!`);
    updateNotificationBadge();
  });

  // Listen for request declined
  socket.on('request_declined', (data) => {
    showNotification('Request Declined', `Your request for ${data.donation.itemName} was not accepted`);
    updateNotificationBadge();
  });

  // Listen for new messages
  socket.on('new_message', (data) => {
    if (window.location.pathname.includes('/chat')) {
      loadChatMessages(data.donationId);
    } else {
      showNotification('New Message', 'You have a new message');
    }
    updateNotificationBadge();
  });

  // Listen for receive message (real-time chat)
  socket.on('receive_message', (message) => {
    if (window.activeChatDonationId === message.donationId) {
      appendMessageToChat(message);
    }
  });

  // Listen for typing indicator
  socket.on('user_typing', (data) => {
    showTypingIndicator(data.isTyping);
  });
}

// Send message via socket
function sendSocketMessage(receiverId, message) {
  if (socket) {
    socket.emit('send_message', { receiverId, message });
  }
}

// Send typing indicator
function sendTypingIndicator(receiverId, isTyping) {
  if (socket) {
    socket.emit('typing', { receiverId, isTyping });
  }
}

// Show browser notification
function showNotification(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/images/logo.png' });
  } else if ('Notification' in window && Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification(title, { body, icon: '/images/logo.png' });
      }
    });
  }
  
  // Also show in-app notification
  showAlert(`${title}: ${body}`, 'info');
}

// Update notification badge
async function updateNotificationBadge() {
  try {
    const data = await apiRequest('/api/notifications');
    const badge = document.getElementById('notification-badge');
    if (badge && data.unreadCount > 0) {
      badge.textContent = data.unreadCount;
      badge.style.display = 'flex';
    } else if (badge) {
      badge.style.display = 'none';
    }
  } catch (error) {
    console.error('Error updating notification badge:', error);
  }
}

// Initialize socket on page load
if (localStorage.getItem('token')) {
  initSocket();
  updateNotificationBadge();
}
