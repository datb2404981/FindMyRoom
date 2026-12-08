<script setup>
import {computed,ref,reactive,onUnmounted} from 'vue'
import Icon from '../components/Icon.vue'
import AppDropdown from '../components/AppDropdown.vue'
import universities from '../../data/university.json'
import {state,validateField,updateAccount} from '../store'
import { optimizeStoredPhoto } from '../image-storage'
const editing=ref(false),confirm=ref(false),notice=ref(''),errors=reactive({}),form=reactive({...state.profile}),uploading=ref(false),activeHint=ref('')
const profileHints={name:'Nhập họ tên đầy đủ, ví dụ: Nguyễn Văn An.',studentId:'Nhập mã trên thẻ sinh viên, ví dụ: 12345678.',birth:'Chọn ngày sinh bằng lịch, ví dụ: 15/08/2005.',cccd:'Nhập đủ 12 chữ số, ví dụ: 012345678901.',taxCode:'Nhập 10 hoặc 13 chữ số, ví dụ: 0123456789.',phone:'Nhập 10 chữ số, bắt đầu bằng 0, ví dụ: 0912345678.',zalo:'Nhập số Zalo gồm 10 chữ số, ví dụ: 0912345678.',email:'Nhập email hợp lệ, ví dụ: an@gmail.com.',address:'Nhập số nhà, đường và phường/xã, ví dụ: 12 đường 3/2, Ninh Kiều.',major:'Nhập tên ngành học, ví dụ: Công nghệ thông tin.',bio:'Giới thiệu ngắn về bạn, ví dụ: thích không gian yên tĩnh và gọn gàng.'}
function showHint(key){if(profileHints[key])activeHint.value=key}
function hideHint(event,key){if(!event.currentTarget.contains(event.relatedTarget)&&activeHint.value===key)activeHint.value=''}
function preventDateTyping(event){if(event.key!=='Tab')event.preventDefault()}
const avatar=computed(()=>editing.value?form.avatar:state.profile.avatar)
let noticeTimer
onUnmounted(()=>clearTimeout(noticeTimer))
function showSavedNotice(){clearTimeout(noticeTimer);notice.value='Đã lưu thông tin cá nhân.';noticeTimer=setTimeout(()=>{notice.value=''},5000)}
function startEditing(){clearTimeout(noticeTimer);Object.assign(form,state.profile);editing.value=true;notice.value=''}
const landlord=computed(()=>state.user?.role==='landlord')
const universityOptions=universities.map(university => ({ value: university.university_name, label: university.university_name }))
const fields=computed(()=>landlord.value?[['name','Họ và tên'],['cccd','CCCD'],['taxCode','Mã số thuế'],['gender','Giới tính'],['birth','Ngày sinh','date'],['phone','Số điện thoại','tel'],['zalo','Số điện thoại Zalo','tel'],['email','Email','email'],['address','Địa chỉ']]:[['name','Họ và tên'],['studentId','Mã sinh viên'],['birth','Ngày sinh','date'],['gender','Giới tính'],['school','Trường đại học'],['major','Ngành học'],['phone','Số điện thoại','tel'],['zalo','Số điện thoại Zalo','tel'],['email','Email','email'],['address','Địa chỉ']])
const groups=computed(()=>[
 {id:'identity',icon:'user',title:'Thông tin cơ bản',description:'Thông tin cá nhân của bạn.',fields:fields.value.filter(([key])=>!['phone','zalo','email','address'].includes(key))},
 {id:'contact',icon:'phone',title:'Thông tin liên hệ',description:'Giúp mọi người kết nối với bạn.',fields:fields.value.filter(([key])=>['phone','zalo','email','address'].includes(key))}
])
function save(){if(uploading.value)return;Object.keys(errors).forEach(k=>delete errors[k]);for(const k of ['name','email','phone','zalo']){const e=validateField(k,form[k]);if(e)errors[k]=e}if(!Object.keys(errors).length)confirm.value=true}
async function commit(){try{await updateAccount(form);editing.value=false;confirm.value=false;showSavedNotice()}catch(error){confirm.value=false;notice.value=error.message;if(error.field)errors[error.field]=error.message}}
async function upload(e){
 const file=e.target.files[0];e.target.value=''
 if(!file||uploading.value)return
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024){notice.value='Chọn ảnh JPG, PNG, WEBP tối đa 5 MB.';return}
 uploading.value=true
 try{
  const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})
  form.avatar=await optimizeStoredPhoto(url)
  notice.value=''
 }catch{notice.value='Không đọc được ảnh đại diện. Vui lòng chọn lại.'}
 finally{uploading.value=false}
}
</script>
<template><div v-if="!state.user" class="container empty-state"><span class="empty-icon"><Icon name="user" :size="40"/></span><h1>Không gian của riêng bạn</h1><p>Đăng nhập để xem hồ sơ và quản lý bài đăng.</p><RouterLink to="/dang-nhap?redirect=/ho-so" class="button primary">Đăng nhập <Icon name="arrow" :size="18"/></RouterLink></div><div v-else class="container page profile-page"><div class="section-heading"><div><span class="eyebrow">Tài khoản của bạn</span><h1>Thông tin cá nhân</h1></div><button v-if="!editing" class="button secondary" @click="startEditing"><Icon name="edit" :size="17"/>Chỉnh sửa</button></div><p v-if="notice" class="notice" role="status">{{notice}}</p><div class="profile-layout"><aside class="profile-summary"><div class="profile-cover" aria-hidden="true"></div><div class="profile-avatar"><img v-if="avatar" :src="avatar" alt="Ảnh đại diện"><span v-else>{{state.profile.name.split(' ').map(s=>s[0]).slice(-2).join('')}}</span><label v-if="editing" class="avatar-edit"><Icon name="camera" :size="18"/><input type="file" :disabled="uploading" accept="image/jpeg,image/png,image/webp" @change="upload" aria-label="Đổi ảnh đại diện"></label></div><h2>{{state.profile.name}}</h2><p class="muted">{{landlord?'Chủ trọ':'Sinh viên'}}<template v-if="!landlord && state.profile.school"> · {{state.profile.school}}</template></p></aside><form class="form-panel profile-form" :class="{'is-editing':editing}" @submit.prevent="save"><section v-for="group in groups" :key="group.id" class="profile-section" :aria-labelledby="'profile-'+group.id"><div class="profile-section-heading"><span class="profile-section-icon"><Icon :name="group.icon" :size="20"/></span><div><h2 :id="'profile-'+group.id">{{group.title}}</h2><p>{{group.description}}</p></div></div><div class="form-grid"><component :is="['gender','school'].includes(key) ? 'div' : 'label'" v-for="[key,label,type] in group.fields" :key="key" class="field" :class="{'span-two':['name','email','address'].includes(key)}" @focusin="showHint(key)" @focusout="hideHint($event,key)"><span>{{label}}</span><AppDropdown v-if="key==='gender'" v-model="form[key]" label="Giới tính" :disabled="!editing" :options="['Nam','Nữ','Khác']" /><AppDropdown v-else-if="key==='school'" v-model="form.school" label="Trường đại học" :placeholder="editing ? 'Chọn trường đại học' : 'Chưa cập nhật'" :disabled="!editing" :options="universityOptions" /><input v-else v-model.trim="form[key]" :type="type||'text'" :placeholder="editing ? 'Nhập '+label.toLowerCase() : 'Chưa cập nhật'" :disabled="!editing" :aria-invalid="!!errors[key]" @keydown="type==='date' && preventDateTyping($event)" @beforeinput="type==='date' && $event.preventDefault()"><small class="error" v-if="errors[key]">{{errors[key]}}</small><small v-else-if="editing && activeHint===key && profileHints[key]" class="field-input-hint">Lưu ý: {{profileHints[key]}}</small></component></div></section><div v-if="!landlord" class="form-grid profile-bio"><label class="field span-two" @focusin="showHint('bio')" @focusout="hideHint($event,'bio')"><span>Giới thiệu bản thân</span><textarea v-model="form.bio" :disabled="!editing" rows="4" placeholder="Chia sẻ đôi chút về bạn và thói quen sống…"></textarea><small v-if="editing && activeHint==='bio'" class="field-input-hint">Lưu ý: Giới thiệu ngắn gọn về bản thân và thói quen sống.</small></label></div><div v-if="editing" class="form-actions"><button type="button" class="button secondary" @click="Object.assign(form,state.profile);editing=false">Hủy</button><button class="button primary" :disabled="uploading">Lưu thay đổi <Icon name="check" :size="18"/></button></div></form></div><Teleport to="body"><div v-if="confirm" class="modal-backdrop" @click.self="confirm=false" @keydown.esc="confirm=false"><section class="modal profile-confirm-modal" v-dialog-focus role="dialog" aria-modal="true" aria-labelledby="profile-confirm"><h2 id="profile-confirm">Lưu thay đổi?</h2><p>Thông tin cá nhân của bạn sẽ được cập nhật trên thiết bị này.</p><div class="form-actions"><button class="button secondary" @click="confirm=false">Quay lại</button><button class="button primary" @click="commit">Xác nhận lưu</button></div></section></div></Teleport></div></template>

<style scoped>
.profile-confirm-modal { width: min(440px, 100%); padding: 32px; text-align: center; }
.profile-confirm-modal h2 { font-size: 26px; margin-bottom: 24px; }
.profile-confirm-modal h2::after { content: ''; display: block; width: 180px; max-width: 75%; height: 1px; margin: 12px auto 0; background: var(--line); }
.profile-confirm-modal p { overflow-wrap: anywhere; }
.profile-confirm-modal .form-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 24px; padding-top: 24px; }
.profile-confirm-modal .button { width: 100%; min-width: 0; padding-inline: 12px; white-space: normal; }
@media (max-width: 480px) {
  .profile-confirm-modal { padding: 24px 20px; }
  .profile-confirm-modal h2 { font-size: 23px; }
  .profile-confirm-modal .form-actions { gap: 12px; }
}
.profile-page { max-width: 1120px; }
.profile-page > .section-heading { margin-bottom: 28px; align-items: center; }
.profile-page > .section-heading h1 { font-size: clamp(26px, 3vw, 34px); margin-bottom: 0; }
.profile-layout { grid-template-columns: 270px minmax(0, 1fr); gap: 28px; align-items: start; }
.profile-summary { position: relative; padding: 0 18px 20px; border: 1px solid var(--line); border-radius: 18px; background: #fff; overflow: hidden; }
.profile-cover { height: 88px; margin: 0 -18px; background: var(--cream-deep); border-bottom: 1px solid var(--line); }
.profile-avatar { width: 96px; height: 96px; margin: -48px auto 16px; border: 5px solid #fff; box-shadow: 0 0 0 1px var(--line); font-size: 30px; }
.profile-summary h2 { font-size: 21px; line-height: 1.35; margin: 0 0 8px; overflow-wrap: anywhere; }
.profile-summary > p { margin: 0; font-size: 13px; }



.profile-form { padding: 0 30px; border-radius: 18px; box-shadow: 0 2px 8px #13141404; min-width: 0; }
.profile-section { padding: 28px 0; }
.profile-section + .profile-section { border-top: 1px solid var(--line); }
.profile-section-heading { display: flex; gap: 12px; align-items: center; margin-bottom: 22px; }
.profile-section-icon { display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 42px; height: 42px; border-radius: 12px; background: var(--cream-deep); }
.profile-section-heading h2 { font-size: 18px; line-height: 1.4; margin: 0 0 3px; }
.profile-section-heading p { color: var(--muted); font-size: 13px; margin: 0; }
.profile-form .form-grid { gap: 20px; }
.profile-form .field { position: relative; margin: 0; min-width: 0; font-size: 13px; gap: 7px; }
.profile-form .field-input-hint { position: absolute; top: calc(100% + 2px); left: 0; right: 0; z-index: 2; display: block; overflow: hidden; color: #52666a; font-size: 13px; line-height: 18px; white-space: nowrap; text-overflow: clip; }
.profile-form :is(input, select, textarea) { min-width: 0; min-height: 46px; font-size: 14px; border-radius: 9px; transition: background-color .2s ease, border-color .2s ease; }
.profile-form :is(input, select, textarea):disabled { opacity: 1; color: var(--ink); -webkit-text-fill-color: var(--ink); background: var(--cream); border-color: transparent; cursor: default; }
.profile-form input:disabled::placeholder { color: var(--muted); -webkit-text-fill-color: var(--muted); }
.profile-bio { padding: 0 0 28px; }
.profile-form .form-actions { padding: 20px 0 24px; margin: 0; border-top: 1px solid var(--line); }
@media (max-width: 800px) {
  .profile-layout { grid-template-columns: 225px minmax(0, 1fr); gap: 20px; }
  .profile-form { padding-inline: 22px; }
}
@media (max-width: 600px) {
  .profile-layout { display: grid; grid-template-columns: minmax(0, 1fr); }
  .profile-page > .section-heading { gap: 12px; flex-wrap: wrap; }
  .profile-summary { padding-bottom: 16px; }

  .profile-form { padding-inline: 20px; }
  .profile-form .form-grid { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .profile-section { padding-block: 24px; }
  .profile-section-heading h2 { font-size: 17px; }
}
@media (prefers-reduced-motion: reduce) {

}
</style>
