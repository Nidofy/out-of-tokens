import {LeadMessage,type LeadProps} from './city-life.js';

import {useEffect,useState} from 'preact/hooks';
import {Dialog} from './dialog.js';
import {Icon} from './icons.js';
import {names} from './presentation.js';
import {castPosters as characterPosters} from './character-profiles.js';
import {emotionForThreadContext,resolveExpressionAvatarArt} from './art/portrait-resolver.js';
import {messengerStatusCopy} from './experience-ui-copy.js';
import {describeActivityPreview} from './experience-adapter.js';
import {isThreadUnread} from './experience-ui-state.js';
import {rigId} from './art/appearance.js';
import type {GameView,ActivityPreview} from 'oot-platform';
import type {Command} from 'oot-core';
import type {LivingThreadView} from './living-adapter.js';

type Props={
 leadNote?:LeadProps|undefined;
 open:boolean;
 close:()=>void;
 view:GameView;
 threads:readonly LivingThreadView[];
 readIds:ReadonlySet<string>;
 onMarkRead:(threadId:string)=>void;
 english:boolean;
 still:boolean;
 locked:boolean;
 previewActivity?:(cmd:Command)=>ActivityPreview;
 onReply:(threadId:string,replyIndex:number)=>void;
 returnFocus?:()=>HTMLElement|null;
};

export function MessengerDrawer({view,leadNote,open,close,threads,readIds,onMarkRead,english,still,locked,previewActivity,onReply,returnFocus}:Props){
 const tr=(zh:string,en:string)=>english?en:zh;
 const copy=messengerStatusCopy(english);
 const [selectedId,setSelectedId]=useState<string>('');
 const [typing,setTyping]=useState(false);

 useEffect(()=>{
  if(!open){
   setSelectedId('');
   setTyping(false);
   return;
  }
  setSelectedId(prev=>threads.some(t=>t.id===prev)?prev:'');
 },[open,threads]);

 useEffect(()=>{
  if(!open||still||!selectedId){setTyping(false);return;}
  setTyping(true);
  const t=setTimeout(()=>setTyping(false),280);
  return()=>clearTimeout(t);
 },[selectedId,open,still]);

 if(!open)return null;
 const active=selectedId?threads.find(t=>t.id===selectedId)??null:null;
 const chosen=active&&active.chosenReply!==null?active.replies[active.chosenReply]:null;
 const look=(id:string)=>rigId(view,id);
 const replyPreview=active&&active.replies.length>0&&active.chosenReply===null&&previewActivity
  ?describeActivityPreview(previewActivity({type:'campaign',action:'chat-reply',id:active.id,target:'0'}),english)
  :null;

 const openThreadBody=(thread:LivingThreadView)=>{
  setSelectedId(thread.id);
  if(thread.chosenReply===null&&!readIds.has(thread.id)){
   onMarkRead(thread.id);
  }
 };

 return (
  <Dialog english={english} system className="ui2-messenger-dialog" title={tr('工坊群聊 · 工作台频道','Studio Messenger')} close={close} {...(returnFocus?{returnFocus}:{})}>
   <LeadMessage view={view} note={leadNote} english={english}/>
   <div class="ui2-messenger-layout">
    <div class="ui2-thread-list" role="tablist" aria-label={tr('群聊话题列表','Message threads')}>
     {threads.length===0&&<p class="ui2-muted-note">{tr('还没有收发过群聊动态。','No chat threads yet.')}</p>}
     {threads.map(t=>{
      const unread=isThreadUnread(t,readIds);
      const replied=t.chosenReply!==null;
      const speaker=t.messages[0]?.speaker??'qwen';
      const statusText=!t.replies.length&&!unread?tr('已收藏','Archived'):replied?copy.repliedBadge:unread?copy.unreadBadge:copy.readPendingBadge;
      return (
       <button
        key={t.id}
        role="tab"
        aria-selected={active?.id===t.id}
        data-thread-state={replied?'replied':unread?'unread':'read'}
        class="ui2-thread-item"
        onClick={()=>openThreadBody(t)}
       >
        <img src={resolveExpressionAvatarArt(look(speaker),emotionForThreadContext(`${t.title} ${t.titleEn}`))} alt=""/>
        <span>
         <b>{english?t.titleEn:t.title}</b>
         <small>{statusText}</small>
        </span>
        {unread&&<i class="ui2-dot" aria-label={tr('未读','Unread')}/>}
       </button>
      );
     })}
    </div>

    <section class="ui2-chat-stream" aria-label={tr('对话内容','Chat stream')}>
     {active?(
      <>
       <header class="ui2-chat-header">
        <h4>{english?active.titleEn:active.title}</h4>
        <small>{active.replies.length?copy.streamRule:tr('工坊见闻','Studio moments')}</small>
       </header>
       <div class="ui2-chat-messages">
        {active.messages.map((m,i)=>(
         <div key={i} class="ui2-chat-row" style={{'--poster-color':characterPosters[m.speaker]?.themeColor??'#8b673c'}}>
          <img src={resolveExpressionAvatarArt(look(m.speaker),emotionForThreadContext(`${m.zh} ${m.en}`))} alt=""/>
          <div class="ui2-chat-bubble">
           <b>{names[m.speaker]??m.speaker}</b>
           <p>{english?m.en:m.zh}</p>
          </div>
         </div>
        ))}
        {typing&&<div class="ui2-chat-typing"><span>{tr('对方正在输入…','Typing…')}</span></div>}
        {chosen&&(
         <>
          <div class="ui2-chat-row is-self">
           <div class="ui2-chat-bubble is-self">
            <b>{tr('创始人','Founder')}</b>
            <p>{english?chosen.labelEn:chosen.label}</p>
           </div>
          </div>
          <div class="ui2-chat-row" style={{'--poster-color':characterPosters[chosen.targetActor]?.themeColor??'#8b673c'}}>
           <img src={resolveExpressionAvatarArt(look(chosen.targetActor),'happy')} alt=""/>
           <div class="ui2-chat-bubble">
            <b>{names[chosen.targetActor]??chosen.targetActor} <em class="is-up">+{tr('好感','Aff')} 2</em></b>
            <p>{english?chosen.responseEn:chosen.responseZh}</p>
           </div>
          </div>
         </>
        )}
       </div>
       <footer class="ui2-chat-replies">
        {!active.replies.length?<small>{tr('已收录 · 随时重温','Saved to your archive')}</small>:active.chosenReply===null?(
         <>
          {active.replies.map((r,idx)=>(
           <button key={idx} class="primary" disabled={locked} onClick={()=>onReply(active.id,idx)}>
            <Icon name="chat"/>
            <span>{english?r.labelEn:r.label}</span>
           </button>
          ))}
          <small class="ui2-muted-note ui2-reply-later-note">
           {replyPreview?`${replyPreview.compactText} · `:''}
           {tr('已标为已读 · 可先关闭，稍后随时回来选择一次回复。','Marked as read · Close anytime and reply later once.')}
          </small>
         </>
        ):(
         <small class="ui2-muted-note"><Icon name="check"/> {tr('你已回应本条工坊群聊。','You already replied to this studio thread.')}</small>
        )}
       </footer>
      </>
     ):(
      <div class="ui2-chat-empty">
       <p class="ui2-muted-note">{copy.promptSelect}</p>
      </div>
     )}
    </section>
   </div>
  </Dialog>
 );
}
