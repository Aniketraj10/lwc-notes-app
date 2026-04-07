import { LightningElement, wire } from 'lwc';
import createNoteRecord from '@salesforce/apex/noteTakingController.createNoteRecord'
import getNote from '@salesforce/apex/noteTakingController.getNote'
import updateNoteRecord from '@salesforce/apex/noteTakingController.updateNoteRecord'
import {refreshApex} from '@salesforce/apex'
import LightningConfirm from 'lightning/confirm'
import deleteNoteRecord from '@salesforce/apex/noteTakingController.deleteNoteRecord'

const DEFAULT_NOTE_FORM = {
     Name:"",
     Note_Description__c:""
}

export default class NoteTakingApp extends LightningElement {

     showModal = false
     noteRecord = DEFAULT_NOTE_FORM
     noteList = []
     selectedRecordId
     wiedNoteResult
     formats = [
        'font',
        'size',
        'bold',
        'italic',
        'underline',
        'strike',
        'list',
        'indent',
        'align',
        'link',
        'clean',
        'table',
        'header',
        'color',
    ];

    @wire(getNote)
    noteListInfo(result){
     this.wiedNoteResult = result
     const {data,error} = result
     if(data){
          console.log("data of notes",JSON.stringify(data))
          this.noteList = data.map(item=>{
               let formatedDate = new Date(item.LastModifiedDate).toDateString()
               return{...item,formatedDate}
          })
     }
     if(error){
          console.error("error in fetching",error)
          this.showToastMsg(error.message.body,'error')
     }
    }

    get isFormInvalid(){
     return !(this.noteRecord && this.noteRecord.Note_Description__c && this.noteRecord.Name)
    }

    get ModelName(){
     return this.selectedRecordId ? "Update Note":"Add Note"
    }

     createNoteHandler(){
          this.showModal = true
     }
     closeModelHandler(){
          this.showModal = false
          this.noteRecord = DEFAULT_NOTE_FORM
          this.selectedRecordId = null
     }

     formsubmitHandler(event){
         event.preventDefault();
         console.log("this.noteRecord",JSON.stringify(this.noteRecord))
         if(this.selectedRecordId){
          this.updateNote(this.selectedRecordId)
         }else{
          this.createNote()
         }
     }

     changeHandler(event){
          const {name,value} = event.target
          // const name = event.target.name
          // const value = event.target.value

          this.noteRecord={...this.noteRecord,[name]:value}
     }

     createNote(){
          createNoteRecord({title:this.noteRecord.Name,description:this.noteRecord.Note_Description__c}).then(()=>{
               this.showModal = false;
               this.selectedRecordId = null
               this.showToastMsg("Note created Successfully!!",'success')
               this.refresh()
          }).catch(error=>{
               console.error("error",error.message.body)
               this.showToastMsg(error.message.body,'error')
          })
     }
     showToastMsg(message,variant){
          const elem = this.template.querySelector('c-notification')
          if(elem){
          elem.showToast(message,variant)
         }
     }

     editNoteHandler(event){
         const {recordid} =  event.target.dataset
         const noteRecord = this.noteList.find(item=>item.Id === recordid)
         this.noteRecord = {
                    Name:noteRecord.Name,
                    Note_Description__c:noteRecord.Note_Description__c
          }
          this.selectedRecordId = recordid
          this.showModal = true
     }
     updateNote(noteId){
          const {Name,Note_Description__c} = this.noteRecord
          updateNoteRecord({"noteId":noteId,"title":Name,"description":Note_Description__c}).then(()=>{
               this.showModal = false
               this.selectedRecordId = null
               this.showToastMsg("Note Updated successfully!!",'Success')
               this.refresh()
          }).catch(error=>{
               console.error("error in updating",'error')
               this.showToastMsg(error.message.body,'error')
          })
     }

     refresh(){
          return refreshApex(this.wiedNoteResult)
     }

     deleteNoteHandler(event){
          this.selectedRecordId = event.target.dataset.recordid
          this.handlerConfig()
     }
     async handlerConfig(){
          const result = await LightningConfirm.open({
               message:"Are you sure you want to delete this note?",
               variant:'headerless',
               label:'Delete Confirmation'
          })
          if(result){
               this.deleteHandler()
          }else{
               this.selectedRecordId = null
          }
     }

     deleteHandler(){
          deleteNoteRecord({noteId: this.selectedRecordId}).then(()=>{
               this.showModal = false
               this.selectedRecordId = null
               this.showToastMsg("Note Deleted Successfully!!","success")
               this.refresh()
          }).catch(error=>{
               console.error("Error in deletion",error)
               this.showToastMsg(error.message.body,'error')
          })
     }
     
}