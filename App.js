import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Keyboard,
  SafeAreaView,
  Alert,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CATEGORIES = ["Personal", "Work", "Study", "Fitness"];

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

function TaskCheckbox({ completed }) {
  return (
    <View style={[styles.checkbox, completed && styles.checkboxCompleted]}>
      {completed && <Text style={styles.checkmark}>✓</Text>}
    </View>
  );
}

export default function App() {
  const [task, setTask] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Personal");
  const [todos, setTodos] = useState([]);

  useEffect(() => {
    loadTodos();
  }, []);

  useEffect(() => {
    saveTodos();
  }, [todos]);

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

  const renderHeader = () => (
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
          onPress={startFreshToday}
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

      <Text style={styles.categoryLabel}>Category</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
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
              onPress={() => setSelectedCategory(category)}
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
          onChangeText={setTask}
          onSubmitEditing={addTodo}
          returnKeyType="done"
        />

        <TouchableOpacity style={styles.addButton} onPress={addTodo}>
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      {todos.length > 0 && (
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.clearButton} onPress={clearCompleted}>
            <Text style={styles.clearButtonText}>Clear Completed</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteAllButton}
            onPress={deleteAllTodos}
          >
            <Text style={styles.deleteAllButtonText}>Delete All</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No tasks yet.</Text>
      <Text style={styles.emptySubtext}>Add your first win above.</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={todos}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const colors =
            CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Personal;

          return (
            <View style={styles.todoItem}>
              <TouchableOpacity
                style={styles.todoContent}
                onPress={() => toggleComplete(item.id)}
                activeOpacity={0.7}
              >
                <TaskCheckbox completed={item.completed} />
                <View style={styles.todoBody}>
                  <View style={styles.todoTextRow}>
                    <Text
                      style={[
                        styles.todoText,
                        item.completed && styles.completedText,
                      ]}
                      numberOfLines={2}
                    >
                      {item.text}
                    </Text>
                    <View
                      style={[
                        styles.categoryBadge,
                        { backgroundColor: colors.bg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryBadgeText,
                          { color: colors.text },
                        ]}
                      >
                        {item.category}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteTodo(item.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F6FA",
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 28,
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
