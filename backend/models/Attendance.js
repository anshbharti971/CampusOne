const {make,ref}=require("./factory");
module.exports=make('Attendance',{college:ref('College',{required:true,index:true}),subject:ref('Subject',{required:true}),student:ref('User',{required:true}),date:{type:Date,required:true},status:{type:String,enum:['present','absent','late'],required:true}},{indexes:[[{subject:1,student:1,date:1},{unique:true}],[{student:1}]]});
