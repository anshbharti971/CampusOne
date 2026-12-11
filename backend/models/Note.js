const {make,ref}=require("./factory");
module.exports=make('Note',{college:ref('College',{required:true,index:true}),subject:ref('Subject',{required:true}),title:{type:String,required:true,trim:true},description:{type:String,default:''},fileUrl:String,fileName:String});
