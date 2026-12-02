import {useEffect,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type {DecisionStatus} from '../decision-api';
import {SETTING_CATEGORIES,type SettingCategory} from '../settings-api';
import {layout,typography,type Theme} from '../theme';
import {t,useLocale} from '../i18n';
import {Action,ActionMenu,Copy,ui} from './native-ui';
export interface JournalFilterValue{status?:DecisionStatus;category?:SettingCategory}
export const journalStatusLabel={open:'status.open',decided:'status.decided',reflected:'status.reflected',abandoned:'status.abandoned'} as const;
export const categoryLabel=(category:SettingCategory)=>t(`cat.${category}`);
function FilterChip({label,selected,onPress,theme,disabled}:{label:string;selected:boolean;onPress:()=>void;theme:Theme;disabled:boolean}){
 return <Pressable accessibilityRole="radio" accessibilityState={{checked:selected,disabled}} disabled={disabled} onPress={onPress} hitSlop={4}
  style={({pressed})=>[ui.filterChip,{backgroundColor:selected?theme.accent:theme.card,borderColor:selected?theme.accent:theme.controlLine,opacity:disabled?0.45:pressed?0.75:1}]}>
  {selected&&<Ionicons name="checkmark" size={14} color={theme.onAccent}/>}
  <Text style={[typography.caption,{color:selected?theme.onAccent:theme.text,fontWeight:selected?'600':'400'}]}>{label}</Text>
 </Pressable>;
}
export function JournalFilters({visible,value,onClose,onApply,theme,disabled}:{visible:boolean;value:JournalFilterValue;onClose:()=>void;onApply:(value:JournalFilterValue)=>void;theme:Theme;disabled:boolean}){
 useLocale();
 const [draft,setDraft]=useState(value);
 useEffect(()=>{if(visible)setDraft(value);},[visible,value.status,value.category]);
 return <ActionMenu visible={visible} title={t('filters.title')} theme={theme} onClose={onClose}
  footer={<View style={styles.footer}><View style={styles.footerButton}><Action label={t('filters.clear')} theme={theme} disabled={disabled} onPress={()=>setDraft({})}/></View><View style={styles.footerButton}><Action label={t('filters.apply')} theme={theme} primary disabled={disabled} onPress={()=>onApply(draft)}/></View></View>}>
  <Copy theme={theme} kind="caption">{t('filters.progress')}</Copy>
  <View accessibilityRole="radiogroup" accessibilityLabel={t('filters.progress')} style={ui.chipRow}>{([undefined,'open','decided','reflected','abandoned'] as const).map(status=><FilterChip key={status??'all'} label={status?t(journalStatusLabel[status]):t('filters.anyProgress')} theme={theme} disabled={disabled} selected={draft.status===status} onPress={()=>setDraft({...draft,status})}/>)}</View>
  <Copy theme={theme} kind="caption">{t('filters.category')}</Copy>
  <View accessibilityRole="radiogroup" accessibilityLabel={t('filters.category')} style={ui.chipRow}>{([undefined,...SETTING_CATEGORIES] as const).map(category=><FilterChip key={category??'all'} label={category?categoryLabel(category):t('filters.anyCategory')} theme={theme} disabled={disabled} selected={draft.category===category} onPress={()=>setDraft({...draft,category})}/>)}</View>
 </ActionMenu>;
}
const styles=StyleSheet.create({
 chips:{flexDirection:'row',flexWrap:'wrap',gap:6},
 chip:{flexDirection:'row',alignItems:'center',gap:4,minHeight:40,paddingHorizontal:12,borderRadius:layout.radius.pill,borderWidth:1},
 footer:{flexDirection:'row',gap:layout.space.sm},
 footerButton:{flex:1},
});
