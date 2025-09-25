// App.tsx
import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
  Text,
} from "react-native";
import { initializeApp } from "firebase/app";
import {
  getDatabase,
  ref,
  set,
  onValue,
  remove,
} from "firebase/database";
import { firebaseConfig } from "./firebaseConfig"; // Your Firebase config

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// TypeScript types
interface Position {
  x: number;
  y: number;
}

interface Player {
  id: string;
  x: number;
  y: number;
  color: string;
}

export default function App() {
  const circleSize = 50;
  const arenaWidth = 300;
  const arenaHeight = 500;

  // Unique ID & color for this device/player
  const [playerId] = useState<string>(
    () => Math.random().toString(36).substring(7)
  );
  const [color] = useState<string>(
    `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`
  );

  const [position, setPosition] = useState<Position>({ x: 100, y: 100 });
  const [players, setPlayers] = useState<Record<string, Player>>({});

  // Update player position in Firebase
  const updatePosition = (x: number, y: number) => {
    const player: Player = { id: playerId, x, y, color };
    set(ref(db, `players/${playerId}`), player);
  };

  // Register player on mount, remove on unmount
  useEffect(() => {
    updatePosition(position.x, position.y);
    return () => {
      remove(ref(db, `players/${playerId}`));
    };
  }, []);

  // Listen for all players
  useEffect(() => {
    const playersRef = ref(db, "players");
    return onValue(playersRef, (snapshot) => {
      const data = snapshot.val() || {};
      setPlayers(data);
    });
  }, []);

  // Handle dragging
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (
      _: GestureResponderEvent,
      gestureState: PanResponderGestureState
    ) => {
      let newX = position.x + gestureState.dx;
      let newY = position.y + gestureState.dy;

      // Clamp inside arena
      newX = Math.max(0, Math.min(newX, arenaWidth - circleSize));
      newY = Math.max(0, Math.min(newY, arenaHeight - circleSize));

      setPosition({ x: newX, y: newY });
      updatePosition(newX, newY);
    },
    onPanResponderRelease: () => {},
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Multiplayer Circles 🎮</Text>
      <View style={[styles.arena, { width: arenaWidth, height: arenaHeight }]}>
        {Object.values(players).map((p) => (
          <View
            key={p.id}
            style={[
              styles.circle,
              {
                left: p.x,
                top: p.y,
                width: circleSize,
                height: circleSize,
                borderRadius: circleSize / 2,
                backgroundColor: p.color,
              },
            ]}
          />
        ))}

        {/* Your own circle with border */}
        <View
          {...panResponder.panHandlers}
          style={[
            styles.circle,
            {
              left: position.x,
              top: position.y,
              width: circleSize,
              height: circleSize,
              borderRadius: circleSize / 2,
              backgroundColor: color,
              borderWidth: 3,
              borderColor: "black",
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fafafa",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
  },
  arena: {
    backgroundColor: "#eee",
    borderColor: "#333",
    borderWidth: 3,
    position: "relative",
  },
  circle: {
    position: "absolute",
  },
});
