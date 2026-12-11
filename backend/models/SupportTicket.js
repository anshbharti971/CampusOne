const {make,ref}=require("./factory");
module.exports=make('SupportTicket',{college:ref('College',{default:null,index:true}),subject:{type:String,required:true,maxlength:200},message:{type:String,required:true,maxlength:5000},status:{type:String,enum:['open','in_progress','resolved'],default:'open'},reply:{type:String,default:''}});
