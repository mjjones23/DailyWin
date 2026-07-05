import React, { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Alert,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CATEGORIES = ["Personal", "Work", "Study", "Fitness"];
const STREAK_KEY = "dailywin_streak";

const CATEGORY_COLORS = {
  Personal: { bg: "#E0E7FF", text: "#4338CA" },
  Work: { bg: "#DBEAFE", text: "#1D4ED8" },
  Study: { bg: "#FEF3C7", text: "#B45309" },
  Fitness: { bg: "#D1FAE5", text: "#047857" },
};

const getTodayLabel = () =>
  new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

const getDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getYesterdayKey = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return getDateKey(date);
};

const getDisplayStreak = (streak, lastWinDate) => {
  if (!lastWinDate || streak === 0) {
    return 0;
  }

  const today = getDateKey();
  const yesterday = getYesterdayKey();

  if (lastWinDate === today || lastWinDate === yesterday) {
    return streak;
  }

  return 0;
};

const formatStreakLabel = (count) => `${count} ${count === 1 ? "day" : "days"}`;

const MOTIVATIONAL_QUOTES = [
  "Small steps every day lead to big wins.",
  "Progress, not perfection.",
  "One task at a time is enough.",
  "Start small. Finish strong.",
  "Today's effort builds tomorrow's momentum.",
  "You do not need to do everything. Just begin.",
  "Consistency beats intensity.",
  "A little progress is still progress.",
  "Show up for yourself today.",
  "Tiny wins add up fast.",
  "Focus on what you can do right now.",
  "Done is better than perfect.",
  "Keep stacking your wins.",
  "Every completed task is a victory.",
];

const getDailyQuote = () => {
  const today = getDateKey();
  const dayNumber = Number(today.replace(/-/g, ""));
  const index = dayNumber % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[index];
};

function TaskCheckbox({ completed }) {
  return (
    <View style={[styles.checkbox, completed && styles.checkboxCompleted]}>
      {completed && <Text style={styles.checkmark}>✓</Text>}
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No tasks yet.</Text>
      <Text style={styles.emptySubtext}>Add your first win above.</Text>
    </View>
  );
}

function AppListHeader({
  completedTasks,
  totalTasks,
  displayStreak,
  dailyQuote,
  selectedCategory,
  onSelectCategory,
  task,
  onChangeTask,
  onAddTask,
  hasTodos,
  onStartFreshToday,
  onClearCompleted,
  onDeleteAll,
}) {
  return (
    <View style={styles.headerContent}>
      <View style={styles.header}>
        <Text style={styles.title}>DailyWin</Text>
        <Text style={styles.subtitle}>Stack small wins every day.</Text>
      </View>

      <View style={styles.todayCard}>
        <View style={styles.todayCardLeft}>
          <Text style={styles.todayLabel}>Today</Text>
          <Text style={styles.dateText}>{getTodayLabel()}</Text>
        </View>
        <TouchableOpacity
          style={styles.startFreshButton}
          onPress={onStartFreshToday}
        >
          <Text style={styles.startFreshButtonText}>Start Fresh Today</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>Today&apos;s Progress</Text>
        <Text style={styles.statsText}>
          {completedTasks} of {totalTasks} tasks completed
        </Text>
      </View>

      <View style={styles.streakCard}>
        <View style={styles.streakCardTop}>
          <Text style={styles.streakTitle}>Daily Streak</Text>
          <Text style={styles.streakValue}>
            {formatStreakLabel(displayStreak)}
          </Text>
        </View>
        <Text style={styles.streakHint}>
          Complete one task today to keep your streak alive.
        </Text>
      </View>

      <View style={styles.quoteCard}>
        <Text style={styles.quoteLabel}>Daily Quote</Text>
        <Text style={styles.quoteText}>&ldquo;{dailyQuote}&rdquo;</Text>
      </View>

      <Text style={styles.categoryLabel}>Category</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
        keyboardShouldPersistTaps="handled"
      >
        {CATEGORIES.map((category) => {
          const isSelected = selectedCategory === category;

          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                isSelected && styles.categoryChipSelected,
              ]}
              onPress={() => onSelectCategory(category)}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  isSelected && styles.categoryChipTextSelected,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Add a new task..."
          placeholderTextColor="#9CA3AF"
          value={task}
          onChangeText={onChangeTask}
          onSubmitEditing={onAddTask}
          returnKeyType="done"
        />

        <TouchableOpacity style={styles.addButton} onPress={onAddTask}>
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      {hasTodos && (
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.clearButton} onPress={onClearCompleted}>
            <Text style={styles.clearButtonText}>Clear Completed</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.deleteAllButton} onPress={onDeleteAll}>
            <Text style={styles.deleteAllButtonText}>Delete All</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function TodoListItem({ item, onToggleComplete, onDelete }) {
  const colors = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Personal;

  return (
    <View style={styles.todoItem}>
      <TouchableOpacity
        style={styles.todoContent}
        onPress={() => onToggleComplete(item.id)}
        activeOpacity={0.7}
      >
        <TaskCheckbox completed={item.completed} />
        <View style={styles.todoBody}>
          <View style={styles.todoTextRow}>
            <Text
              style={[styles.todoText, item.completed && styles.completedText]}
              numberOfLines={2}
            >
              {item.text}
            </Text>
            <View
              style={[styles.categoryBadge, { backgroundColor: colors.bg }]}
            >
              <Text style={[styles.categoryBadgeText, { color: colors.text }]}>
                {item.category}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => onDelete(item.id)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Text style={styles.deleteText}>Delete</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function App() {
  const [task, setTask] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Personal");
  const [todos, setTodos] = useState([]);
  const [streakData, setStreakData] = useState({ streak: 0, lastWinDate: null });
  const [streakLoaded, setStreakLoaded] = useState(false);
  const streakReadyRef = useRef(false);

  useEffect(() => {
    loadTodos();
    loadStreak();
  }, []);

  useEffect(() => {
    saveTodos();
  }, [todos]);

  useEffect(() => {
    if (!streakReadyRef.current) {
      return;
    }

    saveStreak();
  }, [streakData]);

  useEffect(() => {
    if (!streakLoaded) {
      return;
    }

    const hasCompletedTask = todos.some((todo) => todo.completed);
    if (hasCompletedTask) {
      recordWinDay();
    }
  }, [todos, streakLoaded]);

  const loadTodos = async () => {
    try {
      const savedTodos = await AsyncStorage.getItem("dailywin_todos");

      if (savedTodos !== null) {
        const parsed = JSON.parse(savedTodos).map((todo) => ({
          ...todo,
          category: todo.category || "Personal",
        }));
        setTodos(parsed);
      }
    } catch (error) {
      console.log("Error loading todos:", error);
    }
  };

  const saveTodos = async () => {
    try {
      await AsyncStorage.setItem("dailywin_todos", JSON.stringify(todos));
    } catch (error) {
      console.log("Error saving todos:", error);
    }
  };

  const loadStreak = async () => {
    try {
      const savedStreak = await AsyncStorage.getItem(STREAK_KEY);

      if (savedStreak !== null) {
        const parsed = JSON.parse(savedStreak);
        setStreakData({
          streak: parsed.streak || 0,
          lastWinDate: parsed.lastWinDate || null,
        });
      }
    } catch (error) {
      console.log("Error loading streak:", error);
    } finally {
      streakReadyRef.current = true;
      setStreakLoaded(true);
    }
  };

  const saveStreak = async () => {
    try {
      await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(streakData));
    } catch (error) {
      console.log("Error saving streak:", error);
    }
  };

  const recordWinDay = () => {
    setStreakData((prev) => {
      const today = getDateKey();

      if (prev.lastWinDate === today) {
        return prev;
      }

      const yesterday = getYesterdayKey();
      const nextStreak = prev.lastWinDate === yesterday ? prev.streak + 1 : 1;

      return {
        streak: nextStreak,
        lastWinDate: today,
      };
    });
  };

  const addTodo = () => {
    if (task.trim() === "") {
      Alert.alert("DailyWin", "Please enter a task first.");
      return;
    }

    const newTodo = {
      id: Date.now().toString(),
      text: task.trim(),
      category: selectedCategory,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    setTodos([newTodo, ...todos]);
    setTask("");
    Keyboard.dismiss();
  };

  const deleteTodo = (id) => {
    setTodos(todos.filter((todo) => todo.id !== id));
  };

  const toggleComplete = (id) => {
    setTodos(
      todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  const clearCompleted = () => {
    const completedCount = todos.filter((todo) => todo.completed).length;

    if (completedCount === 0) {
      Alert.alert("DailyWin", "No completed tasks to clear.");
      return;
    }

    setTodos(todos.filter((todo) => !todo.completed));
  };

  const deleteAllTodos = () => {
    Alert.alert(
      "DailyWin",
      "Are you sure you want to delete all tasks?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete All",
          style: "destructive",
          onPress: () => setTodos([]),
        },
      ]
    );
  };

  const startFreshToday = () => {
    Alert.alert(
      "DailyWin",
      "Start fresh for today? This will clear all your current tasks.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Start Fresh Today",
          onPress: () => setTodos([]),
        },
      ]
    );
  };

  const completedTasks = todos.filter((todo) => todo.completed).length;
  const totalTasks = todos.length;
  const displayStreak = getDisplayStreak(
    streakData.streak,
    streakData.lastWinDate
  );
  const dailyQuote = getDailyQuote();

  const listHeader = (
    <AppListHeader
      completedTasks={completedTasks}
      totalTasks={totalTasks}
      displayStreak={displayStreak}
      dailyQuote={dailyQuote}
      selectedCategory={selectedCategory}
      onSelectCategory={setSelectedCategory}
      task={task}
      onChangeTask={setTask}
      onAddTask={addTodo}
      hasTodos={todos.length > 0}
      onStartFreshToday={startFreshToday}
      onClearCompleted={clearCompleted}
      onDeleteAll={deleteAllTodos}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <FlatList
          data={todos}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={EmptyState}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TodoListItem
              item={item}
              onToggleComplete={toggleComplete}
              onDelete={deleteTodo}
            />
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F6FA",
  },
  keyboardView: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 40,
    flexGrow: 1,
  },
  headerContent: {
    marginBottom: 2,
  },
  header: {
    marginTop: 4,
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 2,
  },
  todayCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
    gap: 10,
  },
  todayCardLeft: {
    flex: 1,
  },
  todayLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#2563EB",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  startFreshButton: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  startFreshButtonText: {
    color: "#2563EB",
    fontWeight: "600",
    fontSize: 11,
  },
  streakCard: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#2563EB",
  },
  streakCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  streakTitle: {
    color: "#111827",
    fontSize: 13,
    fontWeight: "700",
  },
  streakValue: {
    color: "#2563EB",
    fontSize: 15,
    fontWeight: "800",
  },
  streakHint: {
    color: "#6B7280",
    fontSize: 12,
    lineHeight: 16,
  },
  quoteCard: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  quoteLabel: {
    color: "#2563EB",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  quoteText: {
    color: "#111827",
    fontSize: 13,
    lineHeight: 18,
    fontStyle: "italic",
  },
  statsCard: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#2563EB",
  },
  statsTitle: {
    color: "#111827",
    fontSize: 13,
    fontWeight: "700",
  },
  statsText: {
    color: "#6B7280",
    fontSize: 13,
    marginTop: 2,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6B7280",
    marginBottom: 6,
  },
  categoryRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
    paddingRight: 4,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  categoryChipSelected: {
    borderColor: "#2563EB",
    backgroundColor: "#2563EB",
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6B7280",
  },
  categoryChipTextSelected: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 4,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: "#111827",
  },
  addButton: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  clearButton: {
    paddingVertical: 6,
  },
  clearButtonText: {
    color: "#2563EB",
    fontWeight: "600",
    fontSize: 13,
  },
  deleteAllButton: {
    backgroundColor: "#FEE2E2",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  deleteAllButtonText: {
    color: "#DC2626",
    fontWeight: "600",
    fontSize: 13,
  },
  todoItem: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  todoContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 6,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  checkboxCompleted: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  checkmark: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 12,
  },
  todoBody: {
    flex: 1,
  },
  todoTextRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  todoText: {
    flexShrink: 1,
    fontSize: 14,
    color: "#111827",
    lineHeight: 18,
  },
  completedText: {
    textDecorationLine: "line-through",
    color: "#9CA3AF",
  },
  categoryBadge: {
    flexShrink: 0,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
  deleteButton: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  deleteText: {
    color: "#DC2626",
    fontWeight: "500",
    fontSize: 11,
    opacity: 0.85,
  },
  emptyContainer: {
    alignItems: "center",
    marginTop: 40,
    paddingBottom: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
});
