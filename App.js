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

  const completedTasks = todos.filter((todo) => todo.completed).length;
  const totalTasks = todos.length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>DailyWin</Text>
        <Text style={styles.subtitle}>Stack small wins every day.</Text>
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
          const colors = CATEGORY_COLORS[category];

          return (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                { backgroundColor: colors.bg },
                isSelected && styles.categoryChipSelected,
              ]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  { color: colors.text },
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

      {todos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No tasks yet.</Text>
          <Text style={styles.emptySubtext}>Add your first win above.</Text>
        </View>
      ) : (
        <FlatList
          data={todos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const colors =
              CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Personal;

            return (
              <View style={styles.todoItem}>
                <TouchableOpacity
                  style={styles.todoTextContainer}
                  onPress={() => toggleComplete(item.id)}
                >
                  <View style={styles.todoRow}>
                    <Text
                      style={[
                        styles.todoText,
                        item.completed && styles.completedText,
                      ]}
                    >
                      {item.completed ? "✅ " : "⭕ "}
                      {item.text}
                    </Text>

                    <View
                      style={[
                        styles.categoryBadge,
                        { backgroundColor: colors.bg },
                      ]}
                    >
                      <Text
                        style={[styles.categoryBadgeText, { color: colors.text }]}
                      >
                        {item.category}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteTodo(item.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
    padding: 20,
  },
  header: {
    marginTop: 30,
    marginBottom: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: "900",
    color: "#111827",
  },
  subtitle: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 6,
  },
  statsCard: {
    backgroundColor: "#111827",
    padding: 18,
    borderRadius: 18,
    marginBottom: 18,
  },
  statsTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  statsText: {
    color: "#D1D5DB",
    fontSize: 15,
    marginTop: 6,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
    paddingRight: 4,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "transparent",
  },
  categoryChipSelected: {
    borderColor: "#111827",
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: "700",
  },
  categoryChipTextSelected: {
    fontWeight: "800",
  },
  inputContainer: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 8,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingHorizontal: 12,
    color: "#111827",
  },
  addButton: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 20,
    justifyContent: "center",
    borderRadius: 12,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 16,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  clearButton: {},
  clearButtonText: {
    color: "#2563EB",
    fontWeight: "700",
  },
  deleteAllButton: {
    backgroundColor: "#FEE2E2",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  deleteAllButtonText: {
    color: "#DC2626",
    fontWeight: "800",
  },
  list: {
    paddingBottom: 30,
  },
  todoItem: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  todoTextContainer: {
    flex: 1,
    marginRight: 10,
  },
  todoRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  todoText: {
    fontSize: 16,
    color: "#111827",
    flexShrink: 1,
  },
  completedText: {
    textDecorationLine: "line-through",
    color: "#9CA3AF",
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  deleteButton: {
    backgroundColor: "#FEE2E2",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  deleteText: {
    color: "#DC2626",
    fontWeight: "800",
  },
  emptyContainer: {
    alignItems: "center",
    marginTop: 80,
  },
  emptyText: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
  },
  emptySubtext: {
    fontSize: 15,
    color: "#6B7280",
    marginTop: 6,
  },
});
