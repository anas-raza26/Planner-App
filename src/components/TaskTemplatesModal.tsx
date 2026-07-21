import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { TaskCategory, TaskTemplate } from "../core/types";
import { CATEGORY_META, CATEGORY_ORDER, COLORS } from "../core/constants";
import { SegmentedControl } from "./SegmentedControl";

interface Props {
  visible: boolean;
  templates: TaskTemplate[];
  onClose: () => void;
  onAddSelected: (templates: TaskTemplate[]) => void;
  onCreateTemplate: (text: string, category: TaskCategory) => void;
  onRemoveTemplate: (id: string) => void;
}

/** "Add tasks I repeat often" without retyping them — pick from saved
 *  templates (checkbox multi-select) and add them all to today's
 *  Morning Plan in one tap. The inline form at the bottom lets you
 *  grow the template list right from here, no separate screen needed. */
export function TaskTemplatesModal({ visible, templates, onClose, onAddSelected, onCreateTemplate, onRemoveTemplate }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newText, setNewText] = useState("");
  const [newCategory, setNewCategory] = useState<TaskCategory>("other");

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAdd = () => {
    const chosen = templates.filter((t) => selected.has(t.id));
    if (chosen.length === 0) return;
    onAddSelected(chosen);
    setSelected(new Set());
    onClose();
  };

  const handleCreate = () => {
    if (!newText.trim()) return;
    onCreateTemplate(newText.trim(), newCategory);
    setNewText("");
    setNewCategory("other");
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Task Templates</Text>
          <Text style={styles.subtitle}>Save tasks you repeat often, then add them to today in one tap.</Text>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {templates.length === 0 && <Text style={styles.emptyText}>No templates saved yet — add one below.</Text>}
            {templates.map((t) => {
              const active = selected.has(t.id);
              return (
                <View key={t.id} style={[styles.templateRow, active && styles.templateRowActive]}>
                  <Pressable onPress={() => toggle(t.id)} style={styles.templateTouchArea}>
                    <View style={[styles.checkbox, active && styles.checkboxActive]}>
                      {active && <Text style={styles.checkMark}>✓</Text>}
                    </View>
                    <Text style={styles.templateText} numberOfLines={1}>
                      {CATEGORY_META[t.category].icon} {t.text}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => onRemoveTemplate(t.id)} hitSlop={8} style={styles.removeBtn}>
                    <Text style={styles.removeText}>×</Text>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>

          <TextInput
            value={newText}
            onChangeText={setNewText}
            placeholder="New template task"
            placeholderTextColor={COLORS.faint}
            style={styles.newInput}
          />
          <View style={styles.categoryRow}>
            <SegmentedControl
              value={newCategory}
              onChange={setNewCategory}
              options={CATEGORY_ORDER.map((c) => ({
                value: c,
                label: CATEGORY_META[c].label,
                icon: CATEGORY_META[c].icon,
                text: "#4f6f8f",
                bg: "#e9f0f6",
                border: "#cddcea",
              }))}
            />
            <Pressable onPress={handleCreate} disabled={!newText.trim()} style={[styles.saveBtn, !newText.trim() && styles.saveBtnDisabled]}>
              <Text style={styles.saveBtnText}>+ Save</Text>
            </Pressable>
          </View>

          <View style={styles.actionsRow}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Close</Text>
            </Pressable>
            <Pressable
              onPress={handleAdd}
              disabled={selected.size === 0}
              style={[styles.confirmBtn, selected.size === 0 && styles.confirmBtnDisabled]}
            >
              <Text style={styles.confirmBtnText}>Add to today{selected.size > 0 ? ` (${selected.size})` : ""}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(43,38,32,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "80%",
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
    marginBottom: 14,
  },
  list: {
    maxHeight: 220,
    marginBottom: 12,
  },
  listContent: {
    gap: 8,
  },
  emptyText: {
    fontSize: 12.5,
    fontStyle: "italic",
    color: COLORS.faint,
  },
  templateRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  templateRowActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentBg,
  },
  templateTouchArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "#d8c9ae",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  checkMark: {
    fontSize: 10,
    color: "#ffffff",
    fontWeight: "700",
  },
  templateText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
  },
  removeBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  removeText: {
    fontSize: 16,
    color: COLORS.faint,
  },
  newInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardAlt,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.text,
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  saveBtn: {
    borderWidth: 1,
    borderColor: COLORS.aiBorder,
    backgroundColor: COLORS.aiBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: COLORS.ai,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.muted,
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#ffffff",
  },
});