
## 🔧 Technical Implementation

### State Management
- **React Hooks**: Uses useState and useEffect for state management
- **Local Storage**: Persists fights, bets, and balance data
- **Real-time Updates**: Multiple setInterval timers for live updates

### Fight Simulation
- **Dynamic Events**: Random fight events with realistic commentary
- **Momentum System**: Fighter momentum affects odds and outcomes
- **Odds Calculation**: American odds based on probability calculations
- **Winner Determination**: Based on accumulated momentum

### Key Components

#### App.js
- Main application logic and state management
- Fight lifecycle management
- Betting system implementation
- Timer and interval management

#### FightCard.js
- Individual fight display component
- Real-time countdown and status updates
- Bet button integration

#### BetModal.js
- Betting interface with wager input
- Fighter selection and odds display
- Bet validation and submission

## 🎨 Styling


<img width="580" height="580" alt="image" src="https://github.com/user-attachments/assets/ecb02bf3-9da1-458d-8e93-8b5b57c1901e" />


The app uses a dark theme with:
- **Primary Colors**: Dark backgrounds with green/red accents
- **Typography**: Clean, modern fonts with good readability
- **Responsive Design**: Works on mobile and desktop
- **Visual Feedback**: Color-coded fight statuses and notifications

## 🔄 Game Mechanics

### Fight Generation
- Fights are randomly generated from a pool of fighters
- No duplicate fighters in simultaneous fights
- Automatic replacement of ended fights

### Betting Logic
- Supports American odds format
- Profit calculation based on odds type
- Automatic payout processing
- Balance updates with transaction history

### Timer System
- 1-second intervals for countdowns
- Separate timers for events and fight updates
- Automatic fight state transitions

## 🛠️ Development

### Available Scripts
- `npm start`: Start development server
- `npm build`: Build for production
- `npm test`: Run test suite
- `npm eject`: Eject from Create React App

### Code Style
- ES6+ JavaScript with React Hooks
- Component-based architecture
- Consistent naming conventions
- Comprehensive logging for debugging

## 📱 Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge

## 🔮 Future Enhancements

Potential features for future versions:
- User accounts and authentication
- Leaderboards and statistics
- More fighter types and fighting styles
- Tournament modes
- Social features and sharing
- Mobile app version
- Real fighter integration
- Advanced betting options (parlays, etc.)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is for educational and entertainment purposes.

## 🎉 Acknowledgments

- React team for the excellent framework
- Create React App for the build setup
- Community for inspiration and feedback

---

**Start betting and may the odds be in your favor!** 🍀
