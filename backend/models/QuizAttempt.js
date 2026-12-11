const {make,ref}=require("./factory");
module.exports=make('QuizAttempt',{college:ref('College',{required:true,index:true}),quiz:ref('Quiz',{required:true}),subject:ref('Subject',{required:true}),student:ref('User',{required:true}),answers:[Number],score:Number,total:Number},{indexes:[[{quiz:1,student:1},{unique:true}]]});
