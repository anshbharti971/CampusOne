const {make,ref}=require("./factory");
module.exports=make('ActivityLog',{user:ref('User'),role:String,college:ref('College',{default:null,index:true}),action:String,entity:String,meta:Object,ip:String});
