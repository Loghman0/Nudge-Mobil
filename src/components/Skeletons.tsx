import {StyleSheet,View} from 'react-native';
import {layout,type Theme} from '../theme';
import {Card,SkeletonBar,SkeletonCard,SkeletonCircle} from './native-ui';

/** Loading placeholders that mirror each screen's real layout; no loading text. */
export function StartSkeleton({theme}:{theme:Theme}){
 return <View style={styles.start}>
  <View style={styles.startTop}>
   <SkeletonCircle theme={theme} size={32}/>
   <SkeletonBar theme={theme} width={104} height={24}/>
   <View style={styles.startSpacer}/>
   <SkeletonCircle theme={theme} size={32}/>
  </View>
  <TodaySkeleton theme={theme}/>
  <View style={styles.startTabs}>
   {[0,1,2,3].map(index=><SkeletonCircle key={index} theme={theme} size={28}/>)}
  </View>
 </View>;
}
export function TodaySkeleton({theme}:{theme:Theme}){
 return <Card theme={theme} variant="task" style={styles.today}>
  <SkeletonBar theme={theme} width={110} height={24} radius={layout.radius.pill}/>
  <SkeletonBar theme={theme} width="92%" height={24}/>
  <SkeletonBar theme={theme} width="64%" height={24}/>
  <View style={styles.choices}>
   {[0,1,2,3].map(index=><View key={index} accessible={false} style={[styles.choice,{borderColor:theme.line,backgroundColor:theme.card}]}><SkeletonBar theme={theme} width={`${72-index*9}%`} height={16}/></View>)}
  </View>
  <View style={styles.footer}>
   <SkeletonBar theme={theme} width="30%" height={44}/>
   <SkeletonBar theme={theme} width="64%" height={44}/>
  </View>
 </Card>;
}
export function RowsSkeleton({theme,count=6}:{theme:Theme;count?:number}){
 return <Card theme={theme} style={styles.rows}>
  {Array.from({length:count},(_,index)=><View key={index} style={[styles.row,index>0&&{borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:theme.line}]}>
   <SkeletonCircle theme={theme} size={32}/>
   <View style={styles.rowText}><SkeletonBar theme={theme} width={`${58+(index%3)*12}%`} height={14}/><SkeletonBar theme={theme} width={`${34+(index%2)*10}%`} height={10}/></View>
  </View>)}
 </Card>;
}
export function CardsSkeleton({theme,count=4}:{theme:Theme;count?:number}){
 return <View style={styles.stack}>
  {Array.from({length:count},(_,index)=><Card key={index} theme={theme} style={styles.card}>
   <View style={styles.head}><SkeletonCircle theme={theme} size={32}/><SkeletonBar theme={theme} width={140} height={16}/></View>
   <SkeletonBar theme={theme} width="88%" height={12}/>
   <SkeletonBar theme={theme} width="62%" height={12}/>
  </Card>)}
 </View>;
}
export function FormSkeleton({theme,fields=4}:{theme:Theme;fields?:number}){
 return <View style={styles.stack}>
  {Array.from({length:fields},(_,index)=><View key={index} style={styles.field}>
   <SkeletonBar theme={theme} width={96} height={12}/>
   <SkeletonCard theme={theme} style={styles.input}><SkeletonBar theme={theme} width={`${52+(index%3)*14}%`} height={14}/></SkeletonCard>
  </View>)}
  <SkeletonBar theme={theme} height={48} radius={layout.radius.pill}/>
 </View>;
}
const styles=StyleSheet.create({
 start:{flex:1,paddingHorizontal:layout.gutter,paddingTop:layout.space.sm,gap:layout.space.md},
 startTop:{height:layout.topBar,flexDirection:'row',alignItems:'center',gap:layout.space.sm},
 startSpacer:{flex:1},
 startTabs:{height:64,flexDirection:'row',alignItems:'center',justifyContent:'space-around',paddingHorizontal:layout.space.lg},
 today:{padding:layout.space.md,gap:10,flex:1},
 choices:{gap:8,flex:1,justifyContent:'center'},
 choice:{paddingHorizontal:layout.space.md,height:layout.choiceHeight,justifyContent:'center',borderWidth:1,borderRadius:layout.radius.control},
 footer:{flexDirection:'row',gap:layout.space.sm},
 rows:{paddingHorizontal:layout.space.md},
 row:{height:60,flexDirection:'row',alignItems:'center',gap:layout.space.sm},
 rowText:{flex:1,gap:6},
 stack:{gap:layout.space.md},
 card:{padding:layout.space.sm+4,gap:6},
 head:{flexDirection:'row',alignItems:'center',gap:layout.space.sm,marginBottom:4},
 field:{gap:6},
 input:{paddingHorizontal:layout.space.md,height:56,justifyContent:'center'},
});