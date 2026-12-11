const {make,ref}=require("./factory");
module.exports=make('Assignment',{college:ref('College',{required:true,index:true}),subject:ref('Subject',{required:true}),title:{type:String,required:true,trim:true},description:{type:String,default:''},deadline:{type:Date,required:true},maxMarks:{type:Number,default:10},fileUrl:String,fileName:String});
