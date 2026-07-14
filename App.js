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
const GOAL_OPTIONS = [1, 3, 5];
const HISTORY_KEEP_DAYS = 35;

const STORAGE_KEYS = {
  todos: "dailywin_todos",
  streak: "dailywin_streak",
  goal: "dailywin_daily_goal",
  achievements: "dailywin_achievements",
  weeklyHistory: "dailywin_weekly_history",
};

const CATEGORY_COLORS = {
  Personal: { bg: "#E0E7FF", text: "#4338CA" },
  Work: { bg: "#DBEAFE", text: "#1D4ED8" },
  Study: { bg: "#FEF3C7", text: "#B45309" },
  Fitness: { bg: "#D1FAE5", text: "#047857" },
};

const ACHIEVEMENTS = [
  {
    id: "first_win",
    name: "First Win",
    icon: "✓",
    requirement: "Complete your first task",
    check: ({ lifetimeCompleted }) => lifetimeCompleted >= 1,
  },
  {
    id: "strong_start",
    name: "Strong Start",
    icon: "↑",
    requirement: "Complete 5 total tasks",
    check: ({ lifetimeCompleted }) => lifetimeCompleted >= 5,
  },
  {
    id: "task_crusher",
    name: "Task Crusher",
    icon: "★",
    requirement: "Complete 25 total tasks",
    check: ({ lifetimeCompleted }) => lifetimeCompleted >= 25,
  },
  {
    id: "century_club",
    name: "Century Club",
    icon: "◆",
    requirement: "Complete 100 total tasks",
    check: ({ lifetimeCompleted }) => lifetimeCompleted >= 100,
  },
  {
    id: "streak_3",
    name: "3-Day Streak",
    icon: "3",
    requirement: "Reach a 3-day streak",
    check: ({ streak }) => streak >= 3,
  },
  {
    id: "streak_7",
    name: "7-Day Streak",
    icon: "7",
    requirement: "Reach a 7-day streak",
    check: ({ streak }) => streak >= 7,
  },
  {
    id: "consistency_champion",
    name: "Consistency Champion",
    icon: "◎",
    requirement: "Reach a 30-day streak",
    check: ({ streak }) => streak >= 30,
  },
];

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

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const safeParse = (value, fallback) => {
  try {
    if (value === null || value === undefined) {
      return fallback;
    }
    return JSON.parse(value);
  } catch (error) {
    console.log("Error parsing storage value:", error);
    return fallback;
  }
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

const parseDateKey = (dateKey) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const getMondayKey = (date = new Date()) => {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + diff);
  return getDateKey(next);
};

const getWeekDateKeys = (date = new Date()) => {
  const monday = parseDateKey(getMondayKey(date));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return getDateKey(day);
  });
};

const pruneHistory = (history) => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - HISTORY_KEEP_DAYS);
  const cutoffKey = getDateKey(cutoff);
  const pruned = {};

  Object.keys(history || {}).forEach((key) => {
    if (key >= cutoffKey) {
      pruned[key] = history[key];
    }
  });

  return pruned;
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

const getDailyQuote = () => {
  const today = getDateKey();
  const dayNumber = Number(today.replace(/-/g, ""));
  const index = dayNumber % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[index];
};

const normalizeTodo = (todo) => ({
  ...todo,
  category: todo.category || "Personal",
  completed: Boolean(todo.completed),
  completedAt: todo.completedAt || null,
  hasCountedTowardStats: Boolean(todo.hasCountedTowardStats),
});

const calculateUnlocked = (lifetimeCompleted, streak, previouslyUnlocked = []) => {
  const unlocked = new Set(previouslyUnlocked);

  ACHIEVEMENTS.forEach((badge) => {
    if (badge.check({ lifetimeCompleted, streak })) {
      unlocked.add(badge.id);
    }
  });

  return Array.from(unlocked);
};

const getNextStreakState = (prev) => {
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
};

const getBestDayLabel = (weekKeys, history) => {
  let bestKey = null;
  let bestCount = 0;

  weekKeys.forEach((key) => {
    const count = history[key] || 0;
    if (count > bestCount) {
      bestCount = count;
      bestKey = key;
    }
  });

  if (!bestKey || bestCount === 0) {
    return null;
  }

  return DAY_NAMES[parseDateKey(bestKey).getDay()];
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

function ProgressBar({ progress }) {
  const width = `${Math.max(0, Math.min(100, progress * 100))}%`;

  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width }]} />
    </View>
  );
}

function CollapsibleSection({ title, expanded, onToggle, children }) {
  return (
    <View style={styles.sectionCard}>
      <TouchableOpacity
        style={styles.sectionHeader}
        onPress={onToggle}
        activeOpacity={0.7}
      >
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionToggle}>{expanded ? "−" : "+"}</Text>
      </TouchableOpacity>
      {expanded ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

function AppListHeader({
  todos,
  displayStreak,
  dailyQuote,
  selectedCategory,
  onSelectCategory,
  task,
  onChangeTask,
  onAddTask,
  onStartFreshToday,
  onClearCompleted,
  onDeleteAll,
  goalTarget,
  todayCompletedCount,
  onChangeGoal,
  weeklyInsights,
  achievements,
  showWeekly,
  showAchievements,
  onToggleWeekly,
  onToggleAchievements,
  onShowAchievement,
}) {
  const currentTodos = Array.isArray(todos) ? todos : [];
  const totalTasks = currentTodos.length;
  const completedTasks = currentTodos.filter((todo) =>
    Boolean(todo.completed)
  ).length;
  const goalProgress = Math.min(todayCompletedCount, goalTarget);
  const goalComplete = todayCompletedCount >= goalTarget && goalTarget > 0;
  const hasTodos = totalTasks > 0;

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

      <View style={styles.goalCard}>
        <View style={styles.goalCardTop}>
          <Text style={styles.goalTitle}>Today&apos;s Goal</Text>
          <Text style={styles.goalCount}>
            {goalProgress} of {goalTarget} completed
          </Text>
        </View>

        <ProgressBar progress={goalTarget > 0 ? goalProgress / goalTarget : 0} />

        {goalComplete ? (
          <Text style={styles.goalCompleteText}>Goal completed!</Text>
        ) : (
          <Text style={styles.goalHint}>
            Complete {goalTarget} {goalTarget === 1 ? "task" : "tasks"} today.
          </Text>
        )}

        <View style={styles.goalOptions}>
          {GOAL_OPTIONS.map((option) => {
            const selected = goalTarget === option;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.goalChip, selected && styles.goalChipSelected]}
                onPress={() => onChangeGoal(option)}
              >
                <Text
                  style={[
                    styles.goalChipText,
                    selected && styles.goalChipTextSelected,
                  ]}
                >
                  {option} {option === 1 ? "task" : "tasks"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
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

      <CollapsibleSection
        title="Weekly Insights"
        expanded={showWeekly}
        onToggle={onToggleWeekly}
      >
        {weeklyInsights.hasActivity ? (
          <>
            <Text style={styles.insightLine}>
              {weeklyInsights.weekTotal}{" "}
              {weeklyInsights.weekTotal === 1 ? "task" : "tasks"} completed
            </Text>
            <Text style={styles.insightLine}>
              {formatStreakLabel(displayStreak)} streak
            </Text>
            <Text style={styles.insightLine}>
              Best day: {weeklyInsights.bestDay || "—"}
            </Text>
            <Text style={styles.insightLine}>
              Today: {weeklyInsights.todayCount}{" "}
              {weeklyInsights.todayCount === 1 ? "task" : "tasks"}
            </Text>

            <View style={styles.weekRow}>
              {weeklyInsights.breakdown.map((day) => {
                const barHeight =
                  day.count === 0
                    ? 0
                    : Math.max(
                        6,
                        Math.round(
                          (day.count /
                            Math.max(weeklyInsights.maxDayCount, 1)) *
                            36
                        )
                      );

                return (
                  <View key={day.key} style={styles.weekDay}>
                    <Text style={styles.weekDayLabel}>{day.label}</Text>
                    <View style={styles.weekBarTrack}>
                      <View
                        style={[styles.weekBarFill, { height: barHeight }]}
                      />
                    </View>
                    <Text style={styles.weekDayCount}>{day.count}</Text>
                  </View>
                );
              })}
            </View>
          </>
        ) : (
          <Text style={styles.insightEmpty}>
            No completions this week yet. Finish a task to start your insights.
          </Text>
        )}
      </CollapsibleSection>

      <CollapsibleSection
        title="Achievements"
        expanded={showAchievements}
        onToggle={onToggleAchievements}
      >
        <Text style={styles.lifetimeText}>
          Lifetime completions: {achievements.lifetimeCompleted}
        </Text>
        <View style={styles.badgeGrid}>
          {ACHIEVEMENTS.map((badge) => {
            const unlocked = achievements.unlocked.includes(badge.id);

            return (
              <TouchableOpacity
                key={badge.id}
                style={[styles.badgeCard, unlocked && styles.badgeCardUnlocked]}
                onPress={() => onShowAchievement(badge, unlocked)}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.badgeIcon,
                    unlocked ? styles.badgeIconUnlocked : styles.badgeIconLocked,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeIconText,
                      unlocked && styles.badgeIconTextUnlocked,
                    ]}
                  >
                    {badge.icon}
                  </Text>
                </View>
                <Text
                  style={[styles.badgeName, unlocked && styles.badgeNameUnlocked]}
                  numberOfLines={2}
                >
                  {badge.name}
                </Text>
                <Text style={styles.badgeStatus}>
                  {unlocked ? "Unlocked" : "Locked"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </CollapsibleSection>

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
  const [goalTarget, setGoalTarget] = useState(3);
  const [lifetimeCompleted, setLifetimeCompleted] = useState(0);
  const [unlockedAchievements, setUnlockedAchievements] = useState([]);
  const [weeklyHistory, setWeeklyHistory] = useState({});
  const [hydrated, setHydrated] = useState(false);
  const [showWeekly, setShowWeekly] = useState(true);
  const [showAchievements, setShowAchievements] = useState(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEYS.todos, JSON.stringify(todos)).catch(
      (error) => console.log("Error saving todos:", error)
    );
  }, [todos]);

  useEffect(() => {
    if (!hydratedRef.current) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEYS.streak, JSON.stringify(streakData)).catch(
      (error) => console.log("Error saving streak:", error)
    );
  }, [streakData]);

  useEffect(() => {
    if (!hydratedRef.current) {
      return;
    }
    AsyncStorage.setItem(
      STORAGE_KEYS.goal,
      JSON.stringify({ target: goalTarget })
    ).catch((error) => console.log("Error saving goal:", error));
  }, [goalTarget]);

  useEffect(() => {
    if (!hydratedRef.current) {
      return;
    }
    AsyncStorage.setItem(
      STORAGE_KEYS.achievements,
      JSON.stringify({
        lifetimeCompleted,
        unlocked: unlockedAchievements,
      })
    ).catch((error) => console.log("Error saving achievements:", error));
  }, [lifetimeCompleted, unlockedAchievements]);

  useEffect(() => {
    if (!hydratedRef.current) {
      return;
    }
    AsyncStorage.setItem(
      STORAGE_KEYS.weeklyHistory,
      JSON.stringify(weeklyHistory)
    ).catch((error) => console.log("Error saving weekly history:", error));
  }, [weeklyHistory]);

  const loadAllData = async () => {
    try {
      const [todosRaw, streakRaw, goalRaw, achievementsRaw, historyRaw] =
        await AsyncStorage.multiGet([
          STORAGE_KEYS.todos,
          STORAGE_KEYS.streak,
          STORAGE_KEYS.goal,
          STORAGE_KEYS.achievements,
          STORAGE_KEYS.weeklyHistory,
        ]);

      const parsedTodos = safeParse(todosRaw[1], []);
      if (Array.isArray(parsedTodos)) {
        setTodos(parsedTodos.map(normalizeTodo));
      }

      const parsedStreak = safeParse(streakRaw[1], {
        streak: 0,
        lastWinDate: null,
      });
      setStreakData({
        streak: parsedStreak.streak || 0,
        lastWinDate: parsedStreak.lastWinDate || null,
      });

      const parsedGoal = safeParse(goalRaw[1], { target: 3 });
      const nextGoal = GOAL_OPTIONS.includes(parsedGoal.target)
        ? parsedGoal.target
        : 3;
      setGoalTarget(nextGoal);

      const parsedAchievements = safeParse(achievementsRaw[1], {
        lifetimeCompleted: 0,
        unlocked: [],
      });
      setLifetimeCompleted(parsedAchievements.lifetimeCompleted || 0);
      setUnlockedAchievements(
        Array.isArray(parsedAchievements.unlocked)
          ? parsedAchievements.unlocked
          : []
      );

      const parsedHistory = safeParse(historyRaw[1], {});
      setWeeklyHistory(
        typeof parsedHistory === "object" && parsedHistory !== null
          ? pruneHistory(parsedHistory)
          : {}
      );
    } catch (error) {
      console.log("Error loading app data:", error);
    } finally {
      hydratedRef.current = true;
      setHydrated(true);
    }
  };

  const applyFirstCompletionStats = (nextStreakValue) => {
    const today = getDateKey();

    setWeeklyHistory((prev) => {
      const pruned = pruneHistory(prev);
      return {
        ...pruned,
        [today]: (pruned[today] || 0) + 1,
      };
    });

    setLifetimeCompleted((prevLifetime) => {
      const nextLifetime = prevLifetime + 1;

      setUnlockedAchievements((prevUnlocked) =>
        calculateUnlocked(nextLifetime, nextStreakValue, prevUnlocked)
      );

      return nextLifetime;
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
      completedAt: null,
      hasCountedTowardStats: false,
    };

    setTodos((prev) => [newTodo, ...prev]);
    setTask("");
    Keyboard.dismiss();
  };

  const deleteTodo = (id) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  };

  const toggleComplete = (id) => {
    const currentTodo = todos.find((todo) => todo.id === id);
    if (!currentTodo) {
      return;
    }

    const willComplete = !currentTodo.completed;
    const isFirstCount = willComplete && !currentTodo.hasCountedTowardStats;
    const nextStreakState = isFirstCount
      ? getNextStreakState(streakData)
      : streakData;

    setTodos((prevTodos) =>
      prevTodos.map((todo) => {
        if (todo.id !== id) {
          return todo;
        }

        if (willComplete) {
          return {
            ...todo,
            completed: true,
            completedAt: isFirstCount
              ? new Date().toISOString()
              : todo.completedAt || new Date().toISOString(),
            hasCountedTowardStats: true,
          };
        }

        return {
          ...todo,
          completed: false,
        };
      })
    );

    if (isFirstCount) {
      setStreakData(nextStreakState);
      applyFirstCompletionStats(nextStreakState.streak);
    }
  };

  const clearCompleted = () => {
    const completedCount = todos.filter((todo) => todo.completed).length;

    if (completedCount === 0) {
      Alert.alert("DailyWin", "No completed tasks to clear.");
      return;
    }

    setTodos((prev) => prev.filter((todo) => !todo.completed));
  };

  const deleteAllTodos = () => {
    Alert.alert("DailyWin", "Are you sure you want to delete all tasks?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete All",
        style: "destructive",
        onPress: () => setTodos([]),
      },
    ]);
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

  const changeGoal = (nextGoal) => {
    setGoalTarget(nextGoal);
  };

  const showAchievement = (badge, unlocked) => {
    Alert.alert(
      badge.name,
      unlocked
        ? `Unlocked!\n\n${badge.requirement}`
        : `Locked\n\n${badge.requirement}`
    );
  };

  const completedTasks = todos.filter((todo) => Boolean(todo.completed)).length;
  const totalTasks = todos.length;
  const displayStreak = getDisplayStreak(
    streakData.streak,
    streakData.lastWinDate
  );
  const dailyQuote = getDailyQuote();
  const todayKey = getDateKey();
  const todayCompletedCount = weeklyHistory[todayKey] || 0;
  const weekKeys = getWeekDateKeys();
  const weekTotal = weekKeys.reduce(
    (sum, key) => sum + (weeklyHistory[key] || 0),
    0
  );
  const maxDayCount = Math.max(
    0,
    ...weekKeys.map((key) => weeklyHistory[key] || 0)
  );
  const weeklyInsights = {
    hasActivity: weekTotal > 0,
    weekTotal,
    todayCount: todayCompletedCount,
    bestDay: getBestDayLabel(weekKeys, weeklyHistory),
    maxDayCount,
    breakdown: weekKeys.map((key) => {
      const date = parseDateKey(key);
      return {
        key,
        label: DAY_NAMES[date.getDay()].slice(0, 2),
        count: weeklyHistory[key] || 0,
      };
    }),
  };

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading DailyWin...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <FlatList
          data={todos}
          extraData={{
            todos,
            completedTasks,
            totalTasks,
            todayCompletedCount,
            goalTarget,
            displayStreak,
            dailyQuote,
            selectedCategory,
            task,
            showWeekly,
            showAchievements,
            weekTotal,
            lifetimeCompleted,
            unlockedAchievements,
          }}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <AppListHeader
              todos={todos}
              displayStreak={displayStreak}
              dailyQuote={dailyQuote}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              task={task}
              onChangeTask={setTask}
              onAddTask={addTodo}
              onStartFreshToday={startFreshToday}
              onClearCompleted={clearCompleted}
              onDeleteAll={deleteAllTodos}
              goalTarget={goalTarget}
              todayCompletedCount={todayCompletedCount}
              onChangeGoal={changeGoal}
              weeklyInsights={weeklyInsights}
              achievements={{
                lifetimeCompleted,
                unlocked: unlockedAchievements,
              }}
              showWeekly={showWeekly}
              showAchievements={showAchievements}
              onToggleWeekly={() => setShowWeekly((prev) => !prev)}
              onToggleAchievements={() => setShowAchievements((prev) => !prev)}
              onShowAchievement={showAchievement}
            />
          }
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "600",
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
  goalCard: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  goalCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  goalTitle: {
    color: "#111827",
    fontSize: 13,
    fontWeight: "700",
  },
  goalCount: {
    color: "#2563EB",
    fontSize: 13,
    fontWeight: "700",
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "#E5E7EB",
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#2563EB",
  },
  goalHint: {
    color: "#6B7280",
    fontSize: 12,
    marginBottom: 8,
  },
  goalCompleteText: {
    color: "#047857",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  goalOptions: {
    flexDirection: "row",
    gap: 6,
  },
  goalChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "#F9FAFB",
  },
  goalChipSelected: {
    borderColor: "#2563EB",
    backgroundColor: "#EFF6FF",
  },
  goalChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6B7280",
  },
  goalChipTextSelected: {
    color: "#2563EB",
    fontWeight: "700",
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
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  sectionTitle: {
    color: "#111827",
    fontSize: 13,
    fontWeight: "700",
  },
  sectionToggle: {
    color: "#2563EB",
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 20,
  },
  sectionBody: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 10,
  },
  insightLine: {
    color: "#111827",
    fontSize: 13,
    marginBottom: 4,
  },
  insightEmpty: {
    color: "#6B7280",
    fontSize: 12,
    lineHeight: 17,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 4,
  },
  weekDay: {
    flex: 1,
    alignItems: "center",
  },
  weekDayLabel: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 4,
  },
  weekBarTrack: {
    width: 14,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    justifyContent: "flex-end",
    alignItems: "center",
    overflow: "hidden",
  },
  weekBarFill: {
    width: 14,
    backgroundColor: "#2563EB",
    borderRadius: 8,
  },
  weekDayCount: {
    marginTop: 4,
    color: "#111827",
    fontSize: 10,
    fontWeight: "600",
  },
  lifetimeText: {
    color: "#6B7280",
    fontSize: 12,
    marginBottom: 10,
  },
  badgeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  badgeCard: {
    width: "31%",
    minWidth: 96,
    flexGrow: 1,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  badgeCardUnlocked: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },
  badgeIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  badgeIconLocked: {
    backgroundColor: "#E5E7EB",
  },
  badgeIconUnlocked: {
    backgroundColor: "#2563EB",
  },
  badgeIconText: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
  },
  badgeIconTextUnlocked: {
    color: "#FFFFFF",
  },
  badgeName: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 2,
  },
  badgeNameUnlocked: {
    color: "#111827",
  },
  badgeStatus: {
    color: "#9CA3AF",
    fontSize: 10,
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
