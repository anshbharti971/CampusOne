const {make,ref}=require("./factory");
module.exports=make('Notification',{user:ref('User',{required:true,index:true}),college:ref('College',{default:null}),title:String,message:String,read:{type:Boolean,default:false}});
