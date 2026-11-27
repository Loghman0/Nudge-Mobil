import {Pressable,StyleSheet,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {layout,typography,type Theme} from '../theme';
import {LOCALES,t,type Locale} from '../i18n';
import {Action} from './native-ui';

export function LanguagePicker({theme,value,onSelect,onContinue}:{
  theme:Theme;value:Locale;onSelect:(locale:Locale)=>void;onContinue:()=>void;
}) {
  return <View style={styles.stage}>
    <Text accessibilityRole="header" style={[styles.title,{color:theme.text}]}>{t('lang.title')}</Text>
    <Text style={[styles.body,{color:theme.muted}]}>{t('lang.body')}</Text>
    <View accessibilityRole="radiogroup" style={styles.list}>
      {LOCALES.map(locale=>{
        const selected = locale.id === value;
        return <Pressable key={locale.id} accessibilityRole="radio" accessibilityState={{selected}}
          onPress={()=>onSelect(locale.id)}
          style={({pressed})=>[styles.row,{backgroundColor:selected?theme.selection:pressed?theme.pressed:theme.card,borderColor:selected?theme.accent:theme.line}]}>
          <Text style={[typography.body,{color:theme.text,flex:1,fontWeight:selected?'600':'400'}]}>{locale.native}</Text>
          {selected?<Ionicons name="checkmark-circle" size={22} color={theme.accent}/>:null}
        </Pressable>;
      })}
    </View>
    <Action theme={theme} primary label={t('lang.continue')} onPress={onContinue}/>
  </View>;
}

const styles=StyleSheet.create({
  stage:{gap:layout.space.md,paddingTop:layout.space.md},
  title:{...typography.hero},
  body:{...typography.intro},
  list:{gap:layout.space.xs},
  row:{minHeight:layout.target,flexDirection:'row',alignItems:'center',borderWidth:1,borderRadius:layout.radius.control,paddingHorizontal:layout.space.md},
});
