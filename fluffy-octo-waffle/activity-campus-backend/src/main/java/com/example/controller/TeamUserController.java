package com.example.controller;


import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.example.bean.ResultDTO;
import com.example.entity.Team;
import com.example.entity.TeamUser;
import com.example.service.ITeamService;
import com.example.service.ITeamUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import org.springframework.stereotype.Controller;

import java.util.Date;
import java.util.List;

/**
 * <p>
 *  前端控制器
 * </p>
 *
 * @author 
 * @since 2025-11-24
 */
@RestController
@RequestMapping("/teamUser")
public class TeamUserController {

    @Autowired
    ITeamUserService teamUserService;
    @Autowired
    ITeamService teamService;


    /**
     * 申请加入团队
     * @param teamUser
     * @return
     */
    @PostMapping("/join")
    public ResultDTO joinTeam(@RequestBody TeamUser teamUser){
        Team team = teamService.getById(teamUser.getTeamId());
        teamUser.setCreateTime(new Date());
        teamUser.setAuditState("0");
        if (team.getAuditStatus().equals("0")){ //无需审核
            teamUser.setAuditState("1");
            teamUser.setAuditTime(new Date());
        }
        teamUserService.save(teamUser);
        return ResultDTO.success("申请成功");
    }

    /**
     * 获取我该审核的数据
     * @param userId
     * @param auditState
     * @return
     */
    @GetMapping("getMyAuditList")
    public ResultDTO getMyAuditList(Integer userId,String auditState){
        List<TeamUser> list = teamUserService.getMyAuditList(userId,auditState);
        return ResultDTO.success(list);
    }


    /**
     * 团队加入审核
     * @param teamUser
     * @return
     */
    @PostMapping("/audit")
    public ResultDTO audit(@RequestBody TeamUser teamUser){
        teamUserService.update(new LambdaUpdateWrapper<TeamUser>()
                .eq(TeamUser::getId, teamUser.getId())
                        .set(TeamUser::getAuditTime, new Date())
                .set(TeamUser::getAuditState, teamUser.getAuditState()));
        return ResultDTO.success("审核成功");
    }

    /**
     * 退出团队
     * @param userId
     * @param teamId
     * @return
     */
    @PostMapping("/quitTeam/{userId}/{teamId}")
    public ResultDTO quitTeam(@PathVariable("userId") Integer userId,@PathVariable("teamId") Integer teamId){
        teamUserService.remove(new LambdaQueryWrapper<TeamUser>()
                .eq(TeamUser::getUserId, userId)
                .eq(TeamUser::getTeamId, teamId));
        return ResultDTO.success("退出成功");
    }


}
