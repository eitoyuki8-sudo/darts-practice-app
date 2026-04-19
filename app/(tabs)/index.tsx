import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Calendar from 'expo-calendar';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const targets = ['BULL', '20', '19', '18', '17', '16', '15'];
const hitButtons = [0, 1, 2, 3];

type HistoryItem = {
  id: string;
  savedAt: string;
  target: string;
  round: number;
  hits: number;
  threeCount: number;
  elapsedSeconds: number;
  hitRate: string;
};

export default function HomeScreen() {
  const [round, setRound] = useState(0);
  const [hits, setHits] = useState(0);
  const [threeCount, setThreeCount] = useState(0);
  const [target, setTarget] = useState('BULL');

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);

  const historyRef = useRef<number[]>([]);

  const hitRate =
    round === 0 ? '0.0' : ((hits / (round * 3)) * 100).toFixed(1);

  const saveData = async (nextHistoryList?: HistoryItem[]) => {
    const data = {
      round,
      hits,
      threeCount,
      target,
      elapsedSeconds,
      history: historyRef.current,
      historyList: nextHistoryList ?? historyList,
    };

    await AsyncStorage.setItem('dartsData', JSON.stringify(data));
  };

  useEffect(() => {
    const loadData = async () => {
      const json = await AsyncStorage.getItem('dartsData');

      if (json) {
        const data = JSON.parse(json);
        setRound(data.round ?? 0);
        setHits(data.hits ?? 0);
        setThreeCount(data.threeCount ?? 0);
        setTarget(data.target ?? 'BULL');
        setElapsedSeconds(data.elapsedSeconds ?? 0);
        historyRef.current = data.history ?? [];
        setHistoryList(data.historyList ?? []);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    saveData();
  }, [round, hits, threeCount, target, elapsedSeconds]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    if (isRunning) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRunning]);

  const formattedTime = useMemo(() => {
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    return `${mm}:${ss}`;
  }, [elapsedSeconds]);

  const addHit = (num: number) => {
  if (!isRunning) {
    setIsRunning(true);
  }

  historyRef.current.push(num);

  setRound((prev) => prev + 1);
  setHits((prev) => prev + num);

  if (num === 3) {
    setThreeCount((prev) => prev + 1);
  }
};

  const resetAll = () => {
    setRound(0);
    setHits(0);
    setThreeCount(0);
    setElapsedSeconds(0);
    setIsRunning(false);
    historyRef.current = [];
  };

  const undoOneRound = () => {
    const last = historyRef.current.pop();

    if (last === undefined) return;

    setRound((prev) => Math.max(0, prev - 1));
    setHits((prev) => Math.max(0, prev - last));

    if (last === 3) {
      setThreeCount((prev) => Math.max(0, prev - 1));
    }

    if (historyRef.current.length === 0) {
      setElapsedSeconds(0);
      setIsRunning(false);
    }
  };

  const startTimer = () => {
    setElapsedSeconds(0);
    setIsRunning(true);
  };

  const stopTimer = () => {
    setIsRunning(false);
  };
const saveToCalendar = async () => {
  const { status } = await Calendar.requestCalendarPermissionsAsync();

  if (status !== 'granted') {
    Alert.alert('権限が必要です', 'カレンダーへの保存権限を許可してください');
    return;
  }

  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const defaultCalendar = calendars.find((cal) => cal.allowsModifications);

  if (!defaultCalendar) {
    Alert.alert('保存できません', '使用できるカレンダーが見つかりません');
    return;
  }

  const now = new Date();
  const end = new Date(now);
  end.setMinutes(end.getMinutes() + 30);

  await Calendar.createEventAsync(defaultCalendar.id, {
    title: `ダーツ練習 ${target}`,
    startDate: now,
    endDate: end,
    notes: `ラウンド数: ${round}
命中本数: ${hits}
命中率: ${hitRate}%
3本IN: ${threeCount}
経過時間: ${formattedTime}`,
    timeZone: 'Asia/Tokyo',
  });
};
  const saveHistory = async () => {
  if (round === 0) {
    Alert.alert("保存できません", "まだプレイデータがありません");
    return;
  }

  console.log("saveHistory動いた");

  const newItem: HistoryItem = {
    id: Date.now().toString(),
    savedAt: new Date().toLocaleString(),
    target,
    round,
    hits,
    threeCount,
    elapsedSeconds,
    hitRate,
  };

  const newList = [newItem, ...historyList];
setHistoryList(newList);
console.log("履歴件数:", newList.length);
await saveToCalendar();   // ← これ追加
saveData(newList);
Alert.alert("保存完了", "記録を保存しました");
};

return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.screen}>
          <View style={styles.headerCard}>
            <Text style={styles.headerLabel}>ターゲット：</Text>
            <Text style={styles.headerTarget}>{target}</Text>
          </View>

          <View style={styles.statsCard}>
            <View style={styles.statBox}>
              <Text style={styles.statTitle}>ラウンド数</Text>
              <Text style={styles.statValue}>{round}</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <Text style={styles.statTitle}>命中本数</Text>
              <Text style={styles.statValue}>{hits}</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <Text style={styles.statTitle}>命中率/%</Text>
              <Text style={styles.statValue}>{hitRate}</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <Text style={styles.statTitle}>3本IN</Text>
              <Text style={styles.statValue}>{threeCount}</Text>
            </View>
          </View>

          <View style={styles.targetRow}>
            {targets.map((item) => {
              const isActive = target === item;

              return (
                <Pressable
                  key={item}
                  style={[
                    styles.targetButton,
                    isActive && styles.targetButtonActive,
                  ]}
                  onPress={() => {
                    if (target !== item) {
                      resetAll();
                      setTarget(item);
                    }
                  }}
                >
                  <Text
                    style={[
                      styles.targetButtonText,
                      isActive && styles.targetButtonTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.timerCard}>
  <Text style={styles.timerTitle}>TIME</Text>
  <Text style={styles.timerValue}>{formattedTime}</Text>
</View>

<Pressable
  style={({ pressed }) => [
    styles.saveHistoryButton,
    pressed && styles.pressedWhite,
  ]}
  onPress={saveHistory}
>
  <Text style={styles.saveHistoryButtonText}>記録を保存</Text>
</Pressable>

          <View style={styles.resetRow}>
            <Pressable
  style={({ pressed }) => [
    styles.resetButton,
    pressed && styles.pressedWhite,
  ]}
  onPress={() => {
  Alert.alert(
    "確認",
    "全体をリセットしますか？",
    [
      { text: "いいえ", style: "cancel" },
      { text: "はい", onPress: resetAll }
    ]
  );
}}
>
  <Text style={styles.resetButtonText}>全体リセット</Text>
</Pressable>

            <Pressable
  style={({ pressed }) => [
    styles.undoButton,
    pressed && styles.pressedWhite,
  ]}
  onPress={() => {
    Alert.alert(
      "確認",
      "1ラウンド取り消しますか？",
      [
        { text: "いいえ", style: "cancel" },
        { text: "はい", onPress: undoOneRound }
      ]
    );
  }}
>
  <Text style={styles.undoButtonText}>1ラウンド取り消し</Text>
</Pressable>
          </View>

          <View style={styles.hitRow}>
            {hitButtons.map((num) => (
              <Pressable
  key={num}
  style={({ pressed }) => [
  styles.hitButton,
  styles.hitButtonBlue,
  pressed && styles.pressedWhite,
]}
  onPress={() => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  addHit(num);
}}
>
  <Text style={styles.hitButtonText}>{num}本</Text>
</Pressable>
            ))}
          </View>

          <View style={styles.historyCard}>
            <Text style={styles.historyTitle}>履歴</Text>

            {historyList.length === 0 ? (
              <Text style={styles.historyEmptyText}>
                まだ保存された記録はありません
              </Text>
            ) : (
              historyList.map((item) => (
                <View key={item.id} style={styles.historyItem}>
                  <Text style={styles.historyDate}>{item.savedAt}</Text>
                  <Text style={styles.historyText}>
                    {item.target} / ラウンド {item.round} / 命中 {item.hits} / 命中率 {item.hitRate}%
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0f1218',
  },
  container: {
    flexGrow: 1,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  screen: {
    flex: 1,
    backgroundColor: '#171b22',
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#2b313d',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  headerCard: {
  backgroundColor: '#1c212a',
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#2a3240',
  height: 48,
  paddingHorizontal: 16,
  marginBottom: 12,
  alignItems: 'center',
  justifyContent: 'center',
  flexDirection: 'row',
  shadowColor: '#5ed9ff',
  shadowOpacity: 0.18,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 4,
},
  headerLabel: {
    color: '#f4f7fb',
    fontSize: 26,
    fontWeight: '800',
  },
  headerTarget: {
    color: '#38d7ff',
    fontSize: 28,
    fontWeight: '900',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#11161d',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2d3441',
    paddingVertical: 14,
    paddingHorizontal: 6,
    marginBottom: 18,
    alignItems: 'stretch',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  statBox: {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 120,
  paddingHorizontal: 4,
  minWidth: 70,
},
  statDivider: {
    width: 1,
    backgroundColor: '#2d3441',
  },
  statTitle: {
  color: '#d6dbe4',
  fontSize: 13,
  fontWeight: '700',
  marginBottom: 12,
  textAlign: 'center',
  height: 18,
},
  statValue: {
  color: '#ffffff',
  fontSize: 30,
  fontWeight: '900',
},
  statValueSmall: {
  color: '#ffffff',
  fontSize: 24,
  fontWeight: '900',
},
  targetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
    justifyContent: 'center',
  },
  targetButton: {
  minWidth: 70,
  height: 48,
  backgroundColor: '#151a22',
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#394251',
  paddingHorizontal: 20,
  alignItems: 'center',
  justifyContent: 'center',
  shadowColor: '#000',
  shadowOpacity: 0.35,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 4,
},
  targetButtonActive: {
    backgroundColor: '#12c7f2',
    borderColor: '#8df0ff',
    shadowColor: '#18d9ff',
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 5,
  },
  targetButtonText: {
    color: '#f4f7fb',
    fontSize: 16,
    fontWeight: '800',
  },
  targetButtonTextActive: {
    color: '#ffffff',
  },
  timerCard: {
  backgroundColor: '#11161d',
  borderRadius: 14,
  borderWidth: 1,
  borderColor: '#2d3441',

  height: 48,                // ← 追加（ここが本命）
  paddingHorizontal: 20,     // ← 横だけ残す

  marginBottom: 12,
  alignItems: 'center',
  justifyContent: 'center',

  shadowColor: '#000',
  shadowOpacity: 0.35,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 4,
},
  timerTitle: {
  color: '#d6dbe4',
  fontSize: 10,
  fontWeight: '600',
  marginBottom: 2,
  opacity: 0.6,
},
  timerValue: {
  color: '#ffffff',
  fontSize: 22,
  fontWeight: '900',
  marginBottom: 4,
},
  timerButtonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timerStartButton: {
    backgroundColor: '#0ea5a4',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#7af7f3',
  },
  timerStopButton: {
    backgroundColor: '#384150',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#667085',
  },
  timerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  saveHistoryButton: {
    backgroundColor: '#0ea5a4',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#7af7f3',
    marginBottom: 18,
  },
  saveHistoryButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  resetRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 24,
  },
  resetButton: {
    flex: 1,
    backgroundColor: '#c91919',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ff7777',
    shadowColor: '#ff2b2b',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  resetButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  undoButton: {
    flex: 1,
    backgroundColor: '#1d4ed8',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#7fb3ff',
    shadowColor: '#2563eb',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  undoButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  hitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  hitButton: {
    flex: 1,
    backgroundColor: '#121720',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#384150',
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  hitButtonBlue: {
    borderColor: '#29c8ff',
    shadowColor: '#19beff',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 5,
  },
  hitButtonText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
  },
  historyCard: {
    backgroundColor: '#11161d',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2d3441',
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginTop: 18,
  },
  historyTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 12,
  },
  historyEmptyText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  historyItem: {
    backgroundColor: '#1c212a',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  historyDate: {
    color: '#38d7ff',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  historyText: {
  color: '#f4f7fb',
  fontSize: 13,
},
pressedWhite: {
  opacity: 0.6,
},
});